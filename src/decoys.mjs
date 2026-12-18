// Match only paths outside the one-file R2 namespace. Keep /.well-known/ available.
export const gamePath = 'https://play.oz-coden.com/errors/nice-try/';
const prefixes = [
  '.env', '.git', '.svn', '.hg', '.bzr', '.DS_Store', '.htaccess', '.htpasswd',
  '.aws', '.ssh', '.azure', '.docker', '.kube', '.config', '.terraform',
  '.npmrc', '.yarnrc', '.pypirc', '.netrc', '.bash_history', '.zsh_history',
  '.vscode', '.idea', '.credentials', '.secrets', '.pem', '.key', '.backup',
];
const directories = ['vendor', 'node_modules', 'backup', 'backups', 'secrets', 'private', 'storage/logs'];
// Cover mixed-case variants of the most common prefixes within the dynamic rule budget.
function spellings(name) {
  if (!['.git', '.env', '.svn'].includes(name)) return [name, name.toLowerCase(), name.toUpperCase()];
  return Array.from({length:8}, (_, mask) => '.' + [...name.slice(1)]
    .map((c, i) => mask & (1 << i) ? c.toUpperCase() : c).join(''));
}
export const patterns = [
  ...new Set(prefixes.flatMap(spellings).map(name => '/' + name + '*')),
  ...directories.map(name => '/' + name + '/*'),
];

export const redirects = ['/ /_share/home.html 200', ...patterns.map(p => p + ' ' + gamePath + ' 302'), ''].join('\n');
