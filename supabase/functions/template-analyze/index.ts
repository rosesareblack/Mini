Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { command, templateFileId, fileContent } = await req.json();

        if (!command || !templateFileId) {
            throw new Error('Command and template file ID are required');
        }

        const codestralApiKey = Deno.env.get('CODESTRAL_API_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!codestralApiKey || !supabaseUrl || !serviceRoleKey) {
            throw new Error('Missing required environment variables');
        }

        // Fetch all available components from database
        const componentsResponse = await fetch(`${supabaseUrl}/rest/v1/components?select=*`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json'
            }
        });

        if (!componentsResponse.ok) {
            throw new Error('Failed to fetch components');
        }

        const components = await componentsResponse.json();

        // Create a component knowledge base for AI
        const componentKnowledge = components.map((c: any) => ({
            name: c.name,
            category: c.category,
            description: c.description,
            use_cases: c.use_cases
        }));

        // Use Codestral AI to analyze the command and generate code
        const systemPrompt = `You are an expert React/TypeScript developer helping to modify template files with shadcn/ui components.

Available components:
${JSON.stringify(componentKnowledge, null, 2)}

Given the user's command and the current file content, analyze what components are needed and provide modification instructions.

Return your response in JSON format with:
{
  "analysis": "Brief explanation of what the user wants",
  "selectedComponents": ["component1", "component2"],
  "reasoning": "Why these components were selected",
  "modificationInstructions": "Step-by-step instructions on how to modify the template file",
  "codeSnippet": "Sample code snippet showing the component usage"
}`;

        const userPrompt = `Command: ${command}\n\nCurrent file content:\n${fileContent || 'No content provided'}`;

        const codestralResponse = await fetch('https://codestral.mistral.ai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${codestralApiKey}`
            },
            body: JSON.stringify({
                model: 'codestral-latest',
                messages: [
                    {
                        role: 'system',
                        content: systemPrompt
                    },
                    {
                        role: 'user',
                        content: userPrompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 2000
            })
        });

        if (!codestralResponse.ok) {
            const errorText = await codestralResponse.text();
            throw new Error(`Codestral API error: ${errorText}`);
        }

        const codestralData = await codestralResponse.json();
        const aiResponse = codestralData.choices[0].message.content;

        // Parse AI response
        let parsedResponse;
        try {
            const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                parsedResponse = JSON.parse(jsonMatch[0]);
            } else {
                parsedResponse = JSON.parse(aiResponse);
            }
        } catch (e) {
            parsedResponse = {
                analysis: aiResponse,
                selectedComponents: [],
                reasoning: 'Manual parsing required',
                modificationInstructions: 'See AI response for details',
                codeSnippet: ''
            };
        }

        // Get full component details
        const selectedComponentDetails = components.filter((c: any) => 
            parsedResponse.selectedComponents.includes(c.name)
        );

        // Save modification to database
        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/modifications`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                template_file_id: templateFileId,
                command: command,
                ai_analysis: parsedResponse,
                selected_components: selectedComponentDetails,
                original_content: fileContent || '',
                status: 'pending'
            })
        });

        if (!insertResponse.ok) {
            const errorText = await insertResponse.text();
            console.error('Failed to save modification:', errorText);
        }

        const modificationData = await insertResponse.json();

        return new Response(JSON.stringify({
            data: {
                modificationId: modificationData[0]?.id,
                analysis: parsedResponse.analysis,
                selectedComponents: selectedComponentDetails,
                reasoning: parsedResponse.reasoning,
                modificationInstructions: parsedResponse.modificationInstructions,
                codeSnippet: parsedResponse.codeSnippet,
                rawAiResponse: aiResponse
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Template analyze error:', error);

        const errorResponse = {
            error: {
                code: 'TEMPLATE_ANALYZE_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
