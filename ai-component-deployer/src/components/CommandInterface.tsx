import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface TemplateFile {
  id: string;
  file_name: string;
  file_path: string;
  file_content: string;
  file_type: string;
  repository_id: string;
}

interface Repository {
  id: string;
  name: string;
  full_name: string;
  owner: string;
  default_branch: string;
}

interface AnalysisResult {
  modificationId: string;
  analysis: string;
  selectedComponents: any[];
  reasoning: string;
  modificationInstructions: string;
  codeSnippet: string;
}

export default function CommandInterface() {
  const [isOpen, setIsOpen] = useState(false);
  const [command, setCommand] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [templateFiles, setTemplateFiles] = useState<TemplateFile[]>([]);
  const [selectedRepo, setSelectedRepo] = useState<Repository | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateFile | null>(null);
  const [githubPat, setGithubPat] = useState('');

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
        setResult(null);
        setError(null);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadRepositories();
    }
  }, [isOpen]);

  useEffect(() => {
    if (selectedRepo) {
      loadTemplateFiles(selectedRepo.id);
    }
  }, [selectedRepo]);

  const loadRepositories = async () => {
    const { data } = await supabase
      .from('repositories')
      .select('*')
      .eq('is_connected', true)
      .order('created_at', { ascending: false });
    
    if (data && data.length > 0) {
      setRepositories(data);
      setSelectedRepo(data[0]);
    }
  };

  const loadTemplateFiles = async (repositoryId: string) => {
    const { data } = await supabase
      .from('template_files')
      .select('*')
      .eq('repository_id', repositoryId)
      .order('file_path');
    
    if (data) {
      setTemplateFiles(data);
      if (data.length > 0) {
        setSelectedTemplate(data[0]);
      }
    }
  };

  const handleAnalyze = async () => {
    if (!command.trim()) {
      setError('Please enter a command');
      return;
    }

    if (!selectedTemplate) {
      setError('Please select a template file first');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const { data, error: functionError } = await supabase.functions.invoke('template-analyze', {
        body: {
          command: command.trim(),
          templateFileId: selectedTemplate.id,
          fileContent: selectedTemplate.file_content
        }
      });

      if (functionError) {
        throw new Error(functionError.message);
      }

      if (data?.error) {
        throw new Error(data.error.message);
      }

      if (data?.data) {
        setResult(data.data);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to analyze command');
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = async () => {
    if (!result || !selectedTemplate || !selectedRepo || !githubPat) {
      setError('Missing required information. Please provide GitHub PAT.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const commitMessage = `AI Modification: ${command}`;

      const { data, error: functionError } = await supabase.functions.invoke('github-commit-push', {
        body: {
          repoOwner: selectedRepo.owner,
          repoName: selectedRepo.name,
          githubPat: githubPat,
          filePath: selectedTemplate.file_path,
          fileContent: selectedTemplate.file_content + '\n// TODO: Apply modifications\n' + result.codeSnippet,
          commitMessage: commitMessage,
          branch: selectedRepo.default_branch,
          modificationId: result.modificationId
        }
      });

      if (functionError) {
        throw new Error(functionError.message);
      }

      if (data?.error) {
        throw new Error(data.error.message);
      }

      alert('Successfully committed changes to GitHub!');
      setCommand('');
      setResult(null);
      setIsOpen(false);
      
    } catch (err: any) {
      setError(err.message || 'Failed to commit changes');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 bg-blue-600/90 hover:bg-blue-600 text-white rounded-full px-6 py-3 transition-all duration-200 hover:scale-105 border border-gray-800 z-50"
        style={{ 
          fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
          boxShadow: '0 10px 40px rgba(0, 0, 0, 0.5)'
        }}
      >
        <div className="flex items-center gap-3">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          <span className="font-semibold">AI Template Editor</span>
          <kbd className="px-2 py-1 text-xs bg-white/10 rounded border border-white/20">⌘K</kbd>
        </div>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif' }}>
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsOpen(false)}></div>
      
      <div className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-gray-900 border border-gray-800 rounded-2xl" style={{ boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)' }}>
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-3xl font-bold text-white">
              AI Template Editor
            </h2>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-500 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {repositories.length === 0 ? (
            <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-4 text-center">
              <p className="text-gray-400 text-lg mb-3">
                No repositories connected. Please connect a repository first.
              </p>
              <button
                onClick={() => setIsOpen(false)}
                className="bg-blue-600/90 hover:bg-blue-600 text-white font-semibold px-6 py-3 rounded-lg transition-colors"
              >
                Go to Home
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Repository</label>
                  <select
                    value={selectedRepo?.id || ''}
                    onChange={(e) => {
                      const repo = repositories.find(r => r.id === e.target.value);
                      setSelectedRepo(repo || null);
                    }}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
                  >
                    {repositories.map(repo => (
                      <option key={repo.id} value={repo.id}>
                        {repo.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">Template File</label>
                  <select
                    value={selectedTemplate?.id || ''}
                    onChange={(e) => {
                      const template = templateFiles.find(t => t.id === e.target.value);
                      setSelectedTemplate(template || null);
                    }}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-blue-500 transition-colors"
                  >
                    {templateFiles.length === 0 ? (
                      <option>No templates found</option>
                    ) : (
                      templateFiles.map(template => (
                        <option key={template.id} value={template.id}>
                          {template.file_path}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">GitHub Personal Access Token</label>
                <input
                  type="password"
                  value={githubPat}
                  onChange={(e) => setGithubPat(e.target.value)}
                  placeholder="ghp_xxxxxxxxxxxx (required for committing)"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">Command</label>
                <textarea
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      handleAnalyze();
                    }
                  }}
                  placeholder="Enter your command... (e.g., 'add a contact form section', 'create a pricing table', 'add FAQ accordion')"
                  className="w-full h-32 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors resize-none"
                  disabled={loading}
                />
                <div className="mt-2 flex items-center justify-between text-sm text-gray-500">
                  <span>Press ⌘/Ctrl + Enter to analyze</span>
                  {selectedTemplate && (
                    <span className="bg-gray-800 px-3 py-1 rounded-lg border border-gray-700">
                      {selectedTemplate.file_name}
                    </span>
                  )}
                </div>
              </div>

              {error && (
                <div className="mb-4 bg-red-900/20 border border-red-700/50 rounded-lg p-3">
                  <p className="text-red-400 font-medium">{error}</p>
                </div>
              )}

              {result && (
                <div className="mb-4 space-y-2">
                  <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
                    <h3 className="text-xl font-bold text-white mb-2">AI Analysis</h3>
                    <p className="text-gray-300 mb-3">{result.analysis}</p>
                    
                    <h4 className="text-lg font-semibold text-white mb-2">Selected Components:</h4>
                    <div className="flex flex-wrap gap-2 mb-3">
                      {result.selectedComponents.map((comp, idx) => (
                        <span
                          key={idx}
                          className="bg-blue-600/20 border border-blue-500/30 px-3 py-1.5 rounded-lg text-blue-300 font-medium"
                        >
                          {comp.name}
                        </span>
                      ))}
                    </div>

                    <h4 className="text-lg font-semibold text-white mb-2">Reasoning:</h4>
                    <p className="text-gray-400 mb-3">{result.reasoning}</p>

                    <h4 className="text-lg font-semibold text-white mb-2">Modification Instructions:</h4>
                    <p className="text-gray-400 mb-3">{result.modificationInstructions}</p>

                    {result.codeSnippet && (
                      <>
                        <h4 className="text-lg font-semibold text-white mb-2">Code Snippet:</h4>
                        <pre className="bg-black/40 border border-gray-700 rounded-lg p-3 text-sm text-gray-300 overflow-x-auto">
                          <code>{result.codeSnippet}</code>
                        </pre>
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-4">
                <button
                  onClick={handleAnalyze}
                  disabled={loading || !command.trim() || !selectedTemplate}
                  className="flex-1 bg-blue-600/90 hover:bg-blue-600 disabled:bg-gray-800 disabled:text-gray-600 text-white font-semibold py-3 rounded-lg transition-all disabled:cursor-not-allowed"
                >
                  {loading && !result ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Analyzing...</span>
                    </span>
                  ) : (
                    'Analyze with AI'
                  )}
                </button>

                {result && (
                  <button
                    onClick={handleCommit}
                    disabled={loading || !githubPat}
                    className="flex-1 bg-green-600/90 hover:bg-green-600 disabled:bg-gray-800 disabled:text-gray-600 text-white font-semibold py-3 rounded-lg transition-all disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Committing...</span>
                      </span>
                    ) : (
                      'Commit to GitHub'
                    )}
                  </button>
                )}
              </div>

              <div className="mt-4 bg-gray-800/50 border border-gray-700 rounded-lg p-3">
                <h4 className="text-sm font-semibold text-white mb-2">Example Commands:</h4>
                <div className="space-y-1 text-sm text-gray-400">
                  <p>• "add a contact form section with name, email, and message fields"</p>
                  <p>• "create a pricing table with three tiers"</p>
                  <p>• "add an FAQ accordion with 5 common questions"</p>
                  <p>• "create a testimonial card grid"</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
