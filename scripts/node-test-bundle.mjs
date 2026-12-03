import {build} from 'esbuild';

export function nodeTestBundle(entryPoint) {
  return build({
    entryPoints:[entryPoint],bundle:true,platform:'node',format:'esm',write:false,
    plugins:[{
      name:'reject-worker-sockets-in-node-tests',
      setup(plugin) {
        plugin.onResolve({filter:/^cloudflare:sockets$/},()=>({path:'cloudflare:sockets',namespace:'local-test'}));
        plugin.onLoad({filter:/.*/,namespace:'local-test'},()=>({
          contents:'export function connect() { throw new Error("SMTP sockets require the Worker test runtime."); }',
          loader:'js',
        }));
      },
    }],
  });
}
