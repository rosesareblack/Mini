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
        const { command, pageId } = await req.json();

        if (!command) {
            throw new Error('Command is required');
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

        // Use Codestral AI to analyze the command and select components
        const systemPrompt = `You are an expert UI/UX designer assistant helping to select appropriate shadcn/ui components for a website.

Available components:
${JSON.stringify(componentKnowledge, null, 2)}

Analyze the user's command and select the most appropriate components. Return your response in JSON format with:
{
  "analysis": "Brief explanation of what the user wants",
  "selectedComponents": ["component1", "component2"],
  "reasoning": "Why these components were selected",
  "layoutSuggestion": "How these components should be arranged"
}`;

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
                        content: command
                    }
                ],
                temperature: 0.7,
                max_tokens: 1000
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
            // Try to extract JSON from the response
            const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
                parsedResponse = JSON.parse(jsonMatch[0]);
            } else {
                parsedResponse = JSON.parse(aiResponse);
            }
        } catch (e) {
            // If JSON parsing fails, create a structured response
            parsedResponse = {
                analysis: aiResponse,
                selectedComponents: [],
                reasoning: 'Manual parsing required',
                layoutSuggestion: 'Default layout'
            };
        }

        // Get full component details for selected components
        const selectedComponentDetails = components.filter((c: any) => 
            parsedResponse.selectedComponents.includes(c.name)
        );

        // Save command and analysis to database
        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/commands`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                user_command: command,
                ai_analysis: JSON.stringify(parsedResponse),
                selected_components: selectedComponentDetails,
                page_id: pageId || null
            })
        });

        if (!insertResponse.ok) {
            const errorText = await insertResponse.text();
            console.error('Failed to save command:', errorText);
        }

        return new Response(JSON.stringify({
            data: {
                analysis: parsedResponse.analysis,
                selectedComponents: selectedComponentDetails,
                reasoning: parsedResponse.reasoning,
                layoutSuggestion: parsedResponse.layoutSuggestion,
                rawAiResponse: aiResponse
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Codestral analyze error:', error);

        const errorResponse = {
            error: {
                code: 'ANALYSIS_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
