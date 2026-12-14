import fs from 'node:fs';
import vm from 'node:vm';
export const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
export function registryContext(source=html){
 const ctx=vm.createContext({});
 const options=source.match(/const FX41_PAPER_PRESET_OPTIONS = .*;/)[0];
 const start=source.indexOf('const FXLOW_MATH_OPS ='),end=source.indexOf('/* NODE_GROUPS_START */');
 const fallback=source.indexOf('/* =========================================================\n   Test image');
 vm.runInContext(options+'\n'+source.slice(start,end<0?fallback:end)+';this.registry=NODE_TYPES;',ctx);
 return ctx;
}
export function slice(start,end,source=html){const a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<a)throw Error('Missing source anchor '+start);return source.slice(a,b);}
