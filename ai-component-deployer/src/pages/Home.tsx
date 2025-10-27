import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface Repository {
  id: string;
  name: string;
  full_name: string;
  owner: string;
  url: string;
  default_branch: string;
  is_connected: boolean;
  last_synced_at: string;
  created_at: string;
}

interface TemplateFile {
  id: string;
  file_name: string;
  file_path: string;
  file_type: string;
}

interface Stats {
  repositories: number;
  templates: number;
  modifications: number;
}

function RepositoryCard({ repo, onScan, isScanning }: { repo: Repository; onScan: () => void; isScanning: boolean }) {
  const [isHovered, setIsHovered] = useState(false);
  const lastSynced = repo.last_synced_at ? new Date(repo.last_synced_at) : null;
  const timeSinceSync = lastSynced ? getTimeAgo(lastSynced) : 'Never';

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="bg-gray-900/40 rounded-xl p-4 border border-gray-800 transition-all duration-200 hover:border-gray-700"
      style={{
        fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif',
        boxShadow: isHovered ? '0 8px 24px rgba(0, 0, 0, 0.4)' : '0 2px 12px rgba(0, 0, 0, 0.25)'
      }}
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-white truncate mb-0.5">{repo.name}</h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500">Owner: {repo.owner}</span>
            <span className="text-gray-700">•</span>
            <span className="text-gray-500">Last update: {timeSinceSync}</span>
          </div>
        </div>
        <span className={`flex-shrink-0 ml-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${
          repo.is_connected ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-gray-500/10 text-gray-400 border border-gray-500/20'
        }`}>
          <span className={`w-1 h-1 rounded-full ${repo.is_connected ? 'bg-green-400' : 'bg-gray-400'}`}></span>
          {repo.is_connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>

      {/* Compact Status */}
      <div className="space-y-1.5 mb-3 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-gray-500">Status:</span>
          <div className="flex items-center gap-2">
            <span className="text-gray-400">{repo.is_connected ? 'Synced' : 'Not synced'}</span>
            <span className="text-gray-700">•</span>
            <span className="text-gray-400">Branch: {repo.default_branch}</span>
          </div>
        </div>
      </div>

      {/* Compact Actions */}
      <div className="flex items-center gap-2 pt-3 border-t border-gray-800">
        <button
          onClick={onScan}
          disabled={isScanning}
          className="flex-1 bg-blue-600/80 hover:bg-blue-600 disabled:bg-gray-800 disabled:text-gray-600 text-white text-xs font-medium py-2 px-3 rounded-lg transition-all duration-150 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
        >
          {isScanning ? (
            <>
              <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span>Scanning...</span>
            </>
          ) : (
            <>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <span>Scan</span>
            </>
          )}
        </button>
        <button
          className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium py-2 px-3 rounded-lg transition-colors flex items-center gap-1.5"
        >
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          <span>Analyze</span>
        </button>
      </div>

      {/* Compact URL */}
      <div className="mt-2 pt-2 border-t border-gray-800/50">
        <a
          href={repo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1 group"
        >
          <span className="truncate">{repo.url.replace('https://', '')}</span>
          <svg className="w-2.5 h-2.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      </div>
    </div>
  );
}

function getTimeAgo(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  return date.toLocaleDateString();
}

export default function Home() {
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [templateFiles, setTemplateFiles] = useState<TemplateFile[]>([]);
  const [stats, setStats] = useState<Stats>({ repositories: 0, templates: 0, modifications: 0 });
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [connectLoading, setConnectLoading] = useState(false);
  const [scanLoading, setScanLoading] = useState<string | null>(null);

  const [connectForm, setConnectForm] = useState({
    repoOwner: '',
    repoName: '',
    githubPat: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const { data: repos } = await supabase
      .from('repositories')
      .select('*')
      .order('created_at', { ascending: false });
    
    const { data: templates } = await supabase
      .from('template_files')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    const { data: mods } = await supabase
      .from('modifications')
      .select('*');

    if (repos) setRepositories(repos);
    if (templates) setTemplateFiles(templates);
    
    setStats({
      repositories: repos?.length || 0,
      templates: templates?.length || 0,
      modifications: mods?.length || 0
    });
  };

  const handleConnect = async () => {
    if (!connectForm.repoOwner || !connectForm.repoName || !connectForm.githubPat) {
      alert('Please fill all fields');
      return;
    }

    setConnectLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('github-connect', {
        body: {
          repoOwner: connectForm.repoOwner,
          repoName: connectForm.repoName,
          githubPat: connectForm.githubPat
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error.message);

      setShowConnectModal(false);
      setConnectForm({ repoOwner: '', repoName: '', githubPat: '' });
      await loadData();
    } catch (err: any) {
      alert(`Connection failed: ${err.message}`);
    } finally {
      setConnectLoading(false);
    }
  };

  const handleScanTemplates = async (repo: Repository) => {
    setScanLoading(repo.id);
    try {
      const { data, error } = await supabase.functions.invoke('github-scan-templates', {
        body: {
          repositoryId: repo.id,
          repoOwner: repo.owner,
          repoName: repo.name,
          githubPat: connectForm.githubPat || 'YOUR_GITHUB_PAT',
          branch: repo.default_branch
        }
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error.message);

      alert(`Successfully scanned ${data.data.filesSaved} template files`);
      await loadData();
    } catch (err: any) {
      alert(`Scan failed: ${err.message}`);
    } finally {
      setScanLoading(null);
    }
  };

  return (
    <div className="min-h-screen py-8 px-4" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif' }}>
      <div className="max-w-7xl mx-auto">
        {/* Compact Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            AI Development Assistant
          </h1>
          <p className="text-sm text-gray-400 max-w-2xl mx-auto">
            Connect GitHub repositories, scan template files, and use AI to modify them with shadcn components
          </p>
        </div>

        {/* Compact Stats */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          <div className="bg-gray-900/40 rounded-xl p-3 border border-gray-800" style={{ boxShadow: '0 2px 12px rgba(0, 0, 0, 0.25)' }}>
            <div className="text-2xl font-bold text-blue-500 mb-0.5">{stats.repositories}</div>
            <div className="text-xs text-gray-400">Repositories</div>
          </div>
          <div className="bg-gray-900/40 rounded-xl p-3 border border-gray-800" style={{ boxShadow: '0 2px 12px rgba(0, 0, 0, 0.25)' }}>
            <div className="text-2xl font-bold text-green-500 mb-0.5">{stats.templates}</div>
            <div className="text-xs text-gray-400">Templates</div>
          </div>
          <div className="bg-gray-900/40 rounded-xl p-3 border border-gray-800" style={{ boxShadow: '0 2px 12px rgba(0, 0, 0, 0.25)' }}>
            <div className="text-2xl font-bold text-purple-500 mb-0.5">{stats.modifications}</div>
            <div className="text-xs text-gray-400">Modifications</div>
          </div>
        </div>

        {/* Repositories Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Repositories</h2>
            <button
              onClick={() => setShowConnectModal(true)}
              className="bg-blue-600/80 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span>Connect</span>
            </button>
          </div>

          {repositories.length === 0 ? (
            <div className="bg-gray-900/40 rounded-xl p-8 border border-gray-800 text-center" style={{ boxShadow: '0 2px 12px rgba(0, 0, 0, 0.25)' }}>
              <svg className="w-12 h-12 text-gray-700 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              <p className="text-gray-400 mb-3">No repositories connected yet</p>
              <button
                onClick={() => setShowConnectModal(true)}
                className="bg-blue-600/80 hover:bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors inline-flex items-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                <span>Connect Repository</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {repositories.map((repo) => (
                <RepositoryCard
                  key={repo.id}
                  repo={repo}
                  onScan={() => handleScanTemplates(repo)}
                  isScanning={scanLoading === repo.id}
                />
              ))}
            </div>
          )}
        </div>

        {/* Compact Template Files */}
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Recent Template Files</h2>
          {templateFiles.length === 0 ? (
            <div className="bg-gray-900/40 rounded-xl p-8 border border-gray-800 text-center" style={{ boxShadow: '0 2px 12px rgba(0, 0, 0, 0.25)' }}>
              <p className="text-gray-400 text-sm">No template files found. Connect a repository and scan for templates.</p>
            </div>
          ) : (
            <div className="bg-gray-900/40 rounded-xl border border-gray-800 overflow-hidden" style={{ boxShadow: '0 2px 12px rgba(0, 0, 0, 0.25)' }}>
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-800 bg-gray-900/50">
                    <th className="text-left p-3 text-xs font-semibold text-gray-300">File Name</th>
                    <th className="text-left p-3 text-xs font-semibold text-gray-300">Path</th>
                    <th className="text-left p-3 text-xs font-semibold text-gray-300">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {templateFiles.map((file, idx) => (
                    <tr key={file.id} className={`border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors ${idx === templateFiles.length - 1 ? 'border-b-0' : ''}`}>
                      <td className="p-3 text-xs text-white">{file.file_name}</td>
                      <td className="p-3 text-xs text-gray-400 font-mono">{file.file_path}</td>
                      <td className="p-3 text-xs text-gray-500">{file.file_type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Compact Connect Modal */}
      {showConnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowConnectModal(false)}></div>
          
          <div className="relative w-full max-w-md bg-gray-900 border border-gray-800 rounded-xl shadow-2xl p-6" style={{ boxShadow: '0 20px 60px rgba(0, 0, 0, 0.5)' }}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Connect Repository</h2>
              <button
                onClick={() => setShowConnectModal(false)}
                className="text-gray-500 hover:text-white transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Repository Owner</label>
                <input
                  type="text"
                  value={connectForm.repoOwner}
                  onChange={(e) => setConnectForm({ ...connectForm, repoOwner: e.target.value })}
                  placeholder="e.g., username or org-name"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Repository Name</label>
                <input
                  type="text"
                  value={connectForm.repoName}
                  onChange={(e) => setConnectForm({ ...connectForm, repoName: e.target.value })}
                  placeholder="e.g., my-project"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">GitHub Personal Access Token</label>
                <input
                  type="password"
                  value={connectForm.githubPat}
                  onChange={(e) => setConnectForm({ ...connectForm, githubPat: e.target.value })}
                  placeholder="ghp_xxxxxxxxxxxx"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                <p className="text-xs text-gray-500 mt-1.5">
                  Need a token? <a href="https://github.com/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300">Create one here</a>
                </p>
              </div>

              <button
                onClick={handleConnect}
                disabled={connectLoading}
                className="w-full bg-blue-600/80 hover:bg-blue-600 disabled:bg-gray-800 disabled:text-gray-600 text-white text-sm font-medium py-2.5 px-4 rounded-lg transition-all duration-200 disabled:cursor-not-allowed"
              >
                {connectLoading ? 'Connecting...' : 'Connect Repository'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
