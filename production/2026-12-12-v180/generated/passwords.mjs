import {hash,compare}from './bcrypt.mjs';
export function checkPassword(value){
 if(typeof value!=='string'||[...value].length<8)throw Object.assign(Error('Use at least 8 characters.'),{status:400});
 if(new TextEncoder().encode(value).length>72)throw Object.assign(Error('This password is too long. Please use a shorter password.'),{status:400});
 return value;
}
export const passwords={
 async hash(value){return hash(checkPassword(value),12);},
 async verify(value,stored){if(typeof value!=='string'||new TextEncoder().encode(value).length>72)return false;return compare(value,stored);}
};
