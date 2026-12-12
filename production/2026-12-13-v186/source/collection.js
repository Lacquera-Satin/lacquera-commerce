const INDUSTRIES=[['all','All'],['creative','Creative'],['property','Property & interiors'],['retail','Food & retail'],['wellness','Beauty & wellness'],['finance','Finance'],['law','Law'],['tech','Technology']];
// 25 original two-sided layouts in the same editable primitives as the original nine.
// All positions are full bleed, 300 dpi. Details entered in the sidebar replace the gallery examples.
const pieces=[];
const serif='Georgia',sans='Manrope',mono='Courier New',clear='rgba(0,0,0,0)';
const disk=(x,y,d,c,h=d)=>({...R(x,y,d,h,c),type:'ellipse'});
const rim=(x,y,d,c,sw=4,h=d)=>({...disk(x,y,d,clear,h),stroke:c,sw});
const frame=(x,y,w,h,c,sw=3)=>R(x,y,w,h,clear,{stroke:c,sw});
const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const cross=(x,y,r,c,s=4)=>[R(x-r,y-s/2,r*2,s,c),R(x-s/2,y-r,s,r*2,c)];
const star=(x,y,r,c)=>[...cross(x,y,r,c,Math.round(r*.17)),disk(x-r*.4,y-r*.4,.8*r,c)];
const bloom=(x,y,r,c,seed)=>[...rep(8,i=>disk(x+r*.6*Math.cos(i*Math.PI/4)-r*.4,y+r*.6*Math.sin(i*Math.PI/4)-r*.4,r*.8,c)),disk(x-r*.3,y-r*.3,r*.6,seed)];
const words=(field,x,y,size,color,fit,style='',align='left')=>T(field,PH[field],x,y,size,{font:style.includes('s')?serif:style.includes('m')?mono:sans,italic:style.includes('i'),weight:style.includes('b')?700:400,color,align,fit,baseSize:size});
const who=(...a)=>words('name',...a),job=(...a)=>words('title',...a),brand=(...a)=>words('company',...a);
const info=(x,y,c,w,align='left',fields=['phone','email','website'],style='',size=26)=>fields.map((k,i)=>words(k,x,y+i*(size+12),size,c,w,style,align));
const midAlign='center',right='right';
function addStyle(id,name,ind,person,role,company,palette,make,vertical=false){
 const [paper,ink,accent,back=ink,reverse=paper]=palette;
 const sample={name:person,title:role,company,phone:'+1 202 555 01'+(10+pieces.length),email:person.split(' ')[0].toLowerCase()+'@example.com',website:'example.com',address:'18 Park Lane, New York'};
 pieces.push({id,name,orient:vertical?'portrait':'landscape',industries:ind.split(' '),sample,build(){
  const [front,marks,after]=make(paper,ink,accent,back,reverse);
  const x=vertical?337:562,y=vertical?500:275,w=vertical?510:900;
  return {bg:[paper,back],front,back:[...marks,...(after||[brand(x,y,vertical?57:74,reverse,w,'s',midAlign),...info(x,y+(vertical?105:124),reverse,w,midAlign,['website'])])]};
 }});
}
addStyle('folio','Folio','creative property','Liv Arden','Art Director','Arden Office',['#f9f4ea','#30221d','#a94427'],(p,i,a)=>[
 [R(82,95,957,3,i),brand(84,122,31,i,520,'b'),...info(1040,122,i,390,right,['website']),who(82,245,108,i,944,'s'),job(89,390,35,a,850,'si'),R(84,506,954,2,i),...info(87,534,i,435,'left',['email']),...info(1040,534,i,440,right,['phone'])],
 [R(87,90,950,2,p),R(87,580,950,2,p),...star(562,182,35,a)]
]);
addStyle('afterglow','Afterglow','wellness retail creative','Ava Hale','Ceramic Artist','Form Clay',['#702638','#ffe9cb','#f49072','#ffe4c2','#702638'],(p,i,a)=>[
 [disk(680,86,349,a),disk(680,235,349,i),R(660,384,400,225,p),...rep(5,n=>R(680,397+n*21,349,9,i)),who(90,165,71,i,555,'si'),job(94,262,29,i,525),...info(94,438,i,510)],
 [disk(492,118,140,a),R(492,188,140,70,i),R(492,192,140,3,p)]
]);
addStyle('gridline','Gridline','property tech creative','Leo Grant','Architect','Studio East',['#e1e7e7','#142e41','#c2431b'],(p,i,a)=>[
 [...rep(6,n=>frame(75+n*30,100+n*29,320,315,i,4)),R(77,556,470,7,a),who(608,139,65,i,435,'b'),job(610,229,28,i,423,'m'),...info(610,407,i,420,'left',['phone','email','website'],'m',27)],
 [...rep(4,n=>frame(493+n*16,96+n*15,93,90,p,3))],
 [brand(562,285,66,p,895,'b',midAlign),...info(562,400,p,855,midAlign,['website'],'m')]
]);
addStyle('poppy','Poppy Press','retail creative','Ella Reed','Floral Designer','Petal Post',['#f5d8e1','#a12038','#de4a24','#ae213a','#fff0dc'],(p,i,a,b,v)=>[
 [...bloom(912,183,142,a,'#f5cb3f'),brand(84,88,69,i,665,'sb'),who(89,358,62,i,700,'s'),job(93,440,29,i,710,'si'),...info(94,545,i,450,'left',['phone']),...info(1030,545,i,460,right,['email'])],
 [...bloom(562,166,73,p,'#f5cb3f')],[brand(562,270,89,v,888,'sb',midAlign),...info(562,417,v,800,midAlign,['website'],'s')]
]);
addStyle('harbour','Harbour','finance law','Noah Hart','Managing Partner','Hart Advisory',['#132942','#f4ebdc','#cbaf74'],(p,i,a)=>[
 [frame(64,63,996,549,a,3),...rep(3,n=>R(520+n*34,128,17,56+n*12,a)),who(562,243,73,i,880,'s',midAlign),job(562,340,30,a,834,'si',midAlign),...info(562,460,i,824,midAlign,['email','phone'])],
 [frame(64,63,996,549,p),...rep(3,n=>R(521+n*34,132,17,60+n*12,p))]
]);
addStyle('signal','Signal','tech creative','Evan Lau','Product Engineer','Pulse Labs',['#20202b','#d8f571','#a89bfa'],(p,i,a)=>[
 [...rep(9,n=>R(623+46*n,190-[30,63,95,45,77,111,68,43,22][n],29,[60,126,190,90,154,222,136,86,44][n],n%3===1?i:a,{radius:15})),brand(82,101,42,i,500,'b'),who(81,320,91,i,938,'b'),job(85,448,30,a,820,'m'),...info(85,552,i,468,'left',['email'],'m'),...info(1030,552,i,460,right,['phone'],'m')],
 [...rep(5,n=>R(471+40*n,175-(n%3+1)*22,19,(n%3+1)*44,p,{radius:10}))],
 [brand(562,284,76,p,928,'b',midAlign),...info(562,402,p,854,midAlign,['website'],'m')]
]);
addStyle('tidal','Tidal','wellness creative','Isla Bell','Movement Teacher','Low Tide',['#cde7df','#184b45','#f9f2d9'],(p,i,a)=>[
 [...rep(8,n=>rim(668+n*29,-80,472,i,5,826)),who(85,170,74,i,555,'s'),job(90,266,31,i,538,'si'),...info(92,416,i,535)],
 [...rep(7,n=>rim(798+n*31,-82,520,p,4,854))],
 [brand(85,242,78,p,661,'s'),...info(92,360,p,645,'left',['website'],'si',34)]
]);
addStyle('tabloid','Tabloid','creative retail','Mia Ford','Photographer','Studio Ford',['#f04d2e','#241e21','#ffe6d6'],(p,i,a)=>[
 [who(79,87,137,i,957,'b'),R(90,285,942,7,i),job(91,316,34,i,640,'b'),...star(973,460,74,a),...info(94,466,i,720,'left',['email','phone'],'b',29)],
 [...star(562,162,57,p)],[brand(562,262,100,p,925,'b',midAlign),...info(562,417,a,800,midAlign,['website'])]
]);

addStyle('keystone','Keystone','property finance','Owen Ross','Property Advisor','Civic Realty',['#ede8df','#2f3e34','#bb643d'],(p,i,a)=>[
 [R(0,0,396,675,i),...rep(4,n=>rim(75+26*n,139+26*n,244-52*n,p,4)),R(58,261,300,250,i),...rep(4,n=>[R(75+26*n,261,4,224,p),R(315-26*n,261,4,224,p)]).flat(),R(74,481,246,5,p),
 brand(465,106,30,i,566,'b'),who(461,213,71,i,577,'s'),job(467,306,31,a,561,'si'),...info(468,449,i,562)],
 [R(443,168,237,4,a),R(443,496,237,4,a)]
]);
addStyle('salon','Maison','wellness retail','Jane Boyd','Hair Stylist','Maison Jane',['#f2e6dc','#572d39','#91555f'],(p,i,a)=>[
 [rim(130,71,865,a,3,531),rim(144,82,837,a,2,509),brand(561,160,36,i,545,'si',midAlign),who(561,240,84,i,705,'s',midAlign),job(561,356,28,i,623,'',midAlign),...info(561,429,i,494,midAlign,['email','phone'],'s',25)],
 [rim(126,71,873,p,4,531),rim(144,82,837,p,2,509)]
]);
addStyle('ledger','Ledger','finance law','Henry Lane','Tax Consultant','Lane & Co.',['#fafbf8','#20354b','#1c6467'],(p,i,a)=>[
 [R(86,89,955,15,a),brand(84,143,50,i,740,'s'),R(531,298,2,272,i),who(85,308,58,i,410,'b'),job(86,394,28,a,408),...info(598,318,i,435,'left',['phone','email','website','address'],'',25),R(86,569,953,2,i)],
 [R(86,89,955,14,p),R(86,569,953,3,p)],
 [brand(84,237,76,p,960,'s'),...info(88,395,p,930,'left',['address'])]
]);
addStyle('clover','Clover','retail wellness','Anna Chen','Garden Designer','Fieldwork',['#f5eece','#244830','#b3cc79'],(p,i,a)=>[
 [...rep(4,n=>disk(739+(n%2)*148,149+Math.floor(n/2)*148,145,n===2?i:a)),...cross(886,296,41,p,6),who(91,123,76,i,605,'sb'),job(97,226,32,i,594,'si'),...info(98,424,i,587)],
 [...rep(4,n=>disk(502+(n%2)*62,106+Math.floor(n/2)*62,60,a))]
]);
addStyle('aperture','Aperture','creative tech','Kai Stone','Film Editor','Cut Room',['#261f1c','#fbf2e8','#ffb34b','#ffb34b','#261f1c'],(p,i,a)=>[
 [...[82,965].flatMap(x=>[R(x,83,76,6,i),R(x,584,76,6,i),R(x===82?82:1035,83,6,72,i),R(x===82?82:1035,517,6,72,i)]),disk(523,135,78,a),who(562,253,79,i,841,'b',midAlign),job(562,361,31,a,799,'m',midAlign),...info(562,462,i,742,midAlign,['email','phone'],'m',25)],
 [rim(562-66,116,132,p,4),disk(528,148,68,p)],
 [brand(562,290,88,p,900,'b',midAlign),...info(562,419,p,860,midAlign,['website'],'m')]
]);
addStyle('terrace','Terrace','property creative','Nora Ellis','Interior Designer','Ellis House',['#f1e0c8','#5b271c','#a95135'],(p,i,a)=>[
 [disk(-120,-298,688,a),R(0,0,225,675,i),R(225,453,165,222,a),R(390,531,128,145,i),who(1036,185,76,i,454,'s',right),job(1033,290,30,i,480,'si',right),...info(1035,446,i,465,right)],
 [disk(-280,-255,596,a),disk(824,343,556,a)]
]);
addStyle('barline','Barline','tech finance','Ari Hall','Data Analyst','Metric',['#244bac','#ffffff','#9ddff4'],(p,i,a)=>[
 [brand(93,95,44,i,600,'b'),...rep(12,n=>R(91+80*n,280,6,20+(n%4)*19,a)),R(90,264,943,4,i),who(88,412,78,i,522,'b'),job(93,513,28,a,509,'m'),...info(1037,430,i,377,right,['phone','email','website'],'m',25)],
 [...rep(12,n=>R(91+80*n,90,5,20+(n%4)*20,p)),R(90,75,945,4,p)],
 [brand(89,340,113,p,937,'b'),...info(94,507,p,915,'left',['website'],'m')]
]);
addStyle('bistro','Bistro','retail creative','Hugo Cole','Chef & Owner','Olive Bar',['#f6e6bd','#781c14','#a73721'],(p,i,a)=>[
 [...rep(16,n=>R(70*n,0,35,89,n%2===0?a:i)),...rep(16,n=>R(70*n,586,35,90,n%2===0?a:i)),brand(562,145,100,i,905,'si',midAlign),who(562,317,40,i,805,'b',midAlign),job(562,372,29,i,754,'',midAlign),...info(562,453,i,687,midAlign,['phone','email'],'s')],
 [...rep(16,n=>R(70*n,0,35,89,p)),...rep(16,n=>R(70*n,586,35,90,p))],
 [brand(562,192,96,p,900,'si',midAlign),...info(562,354,p,800,midAlign,['website','address'],'s',30)]
]);
addStyle('column','Column','law finance property','Clara Park','Attorney at Law','Park Legal',['#3b3341','#f4eada','#d0b091'],(p,i,a)=>[
 [R(638,86,2,500,a),...rep(5,n=>R(784+30*n,164,9,272,a)),R(756,133,187,7,a),R(756,460,187,7,a),brand(88,110,34,a,532,'s'),who(85,247,72,i,524,'s'),job(91,341,30,i,506,'si'),...info(89,487,i,508,'left',['email','phone'])],
 [R(562,140,2,77,p),R(562,487,2,67,p)]
]);

addStyle('dawn','Dawn','wellness retail','Maya Dean','Yoga Instructor','Daylight',['#f9e8c4','#6a3827','#bd5434'],(p,i,a)=>[
 [disk(143,137,389,a),R(105,331,472,215,p),...rep(6,n=>R(145+13*n,343+n*19,386-26*n,10-n,a)),who(337,555,72,i,515,'s',midAlign),job(337,650,28,i,499,'si',midAlign),...info(337,877,i,504,midAlign)],
 [disk(243,244,189,p),R(220,340,242,133,i),...rep(4,n=>R(245+8*n,347+n*14,185-16*n,7,p))]
],true);
addStyle('studio-noir','Studio Noir','creative property','Jules Lake','Photographer','Noir Studio',['#202122','#f1efeb','#b6c7cf'],(p,i,a)=>[
 [frame(89,81,492,480,i,4),rim(150,131,371,a,4),disk(216,197,239,i),disk(264,247,142,'#202122'),who(86,648,61,i,499,'b'),job(89,732,26,a,487,'m'),...info(89,893,i,480,'left',['email','website','phone'],'m')],
 [frame(73,74,529,969,p),disk(297,338,80,p)],
 [brand(337,489,62,p,466,'b',midAlign),...info(337,624,p,468,midAlign,['website'],'m')]
],true);
addStyle('atlas','Atlas','law finance','James Hill','Wealth Advisor','Hill Trust',['#123f37','#f3e7cb','#d5ad66'],(p,i,a)=>[
 [frame(65,63,545,994,a),frame(77,75,521,970,a,2),brand(337,154,46,i,424,'s',midAlign),...star(337,360,69,a),who(337,535,63,i,459,'s',midAlign),job(337,623,30,a,458,'si',midAlign),...info(337,832,i,433,midAlign,['email','phone','website'],'s',27)],
 [frame(69,65,537,996,p),...star(337,351,53,p)]
],true);
addStyle('patch','Patch','tech creative','Max Diaz','UI Designer','Modular',['#e0dcff','#2d2268','#6344cb'],(p,i,a)=>[
 [who(85,112,78,i,501,'b'),job(89,216,31,i,489,'m'),...rep(9,n=>R(86+n%3*169,349+Math.floor(n/3)*119,160,110,[0,3,7].includes(n)?i:a,{radius:n%3*26})),...info(88,868,i,482,'left',['email','phone','website'],'m',28)],
 [...rep(3,n=>R(173+n*111,309,101,89,p,{radius:n*20}))],
 [brand(337,501,67,p,507,'b',midAlign),...info(337,615,p,498,midAlign,['website'],'m')]
],true);
addStyle('market','Market','retail creative','Ruby Shaw','Pastry Chef','Plum Bakery',['#fff0dd','#872837','#f5ac9e'],(p,i,a)=>[
 [...rep(9,n=>disk(-10+78*n,0,79,a)),R(0,0,675,42,a),...bloom(337,289,146,a,i),brand(337,487,66,i,508,'si',midAlign),who(337,663,44,i,502,'b',midAlign),job(337,726,26,i,487,'',midAlign),...info(337,873,i,485,midAlign,['email','phone'],'s',29),...rep(9,n=>disk(-10+78*n,1048,79,a)),R(0,1083,675,42,a)],
 [...bloom(337,326,86,a,i)]
],true);
addStyle('gable','Gable','property law','Theo Blake','Estate Agent','North Homes',['#e0e7ef','#213951','#416288'],(p,i,a)=>[
 [R(0,0,675,451,i),R(100,116,312,335,a),R(249,201,241,250,p),R(340,282,69,169,i),R(451,292,108,159,a),brand(84,530,42,i,498,'b'),R(86,618,496,3,i),who(84,675,64,i,502,'s'),job(88,761,28,a,480,'si'),...info(89,881,i,482)],
 [R(213,235,154,176,a),R(299,307,146,104,p)]
],true);
addStyle('iris','Iris','wellness creative','Sofia Lin','Art Therapist','Iris Space',['#e9dffc','#3c2d5c','#a278cf'],(p,i,a)=>[
 [brand(337,112,38,i,485,'s',midAlign),...rep(6,n=>rim(128+n*35,245,244,a,6,298)),who(337,648,69,i,505,'si',midAlign),job(337,742,27,i,492,'',midAlign),...info(337,882,i,482,midAlign,['email','website','phone'])],
 [...rep(5,n=>rim(208+n*26,242,156,p,3,184))]
],true);
addStyle('dash','Dash','tech retail finance','Ben Grey','Founder','Relay',['#d4ee5e','#172921','#254940'],(p,i,a)=>[
 [R(75,90,520,16,i),brand(82,146,65,i,503,'b'),...rep(5,n=>R(76+53*n,330+52*n,307,35,i,{radius:17})),who(82,700,75,i,502,'b'),job(86,810,31,i,486,'m'),...info(86,918,a,483,'left',['phone','email'],'m',28)],
 [...rep(5,n=>R(175+35*n,191+36*n,190,23,p,{radius:11}))],
 [brand(337,488,82,p,499,'b',midAlign),...info(337,646,p,493,midAlign,['website'],'m')]
],true);
TEMPLATES.unshift(...pieces);
