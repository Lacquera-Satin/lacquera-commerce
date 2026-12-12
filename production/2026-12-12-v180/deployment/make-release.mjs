import fs from 'node:fs';import {defaultCategories}from '../src/shop-categories.mjs';
const root=new URL('../',import.meta.url),str=value=>"'"+String(value).replaceAll("'","''")+"'";
const seed=defaultCategories.map((c,i)=>'INSERT OR IGNORE INTO storefront_categories(id,name,description,href,image,visible,sort_order,updated_at) VALUES('+[c.id,c.name,c.description,c.href,c.image].map(str).join(',')+',1,'+((i+1)*10)+',0);').join('\n');
fs.writeFileSync(new URL('generated/release.sql',root),fs.readFileSync(new URL('schema.sql',root),'utf8')+'\n-- Only seed missing categories; preserve owner settings on repeat migrations.\n'+seed+"\nINSERT OR IGNORE INTO studio_settings(key,value) VALUES('shop_all_url','https://lacqueras.com/products/');\n");
