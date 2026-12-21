const sharp=require('sharp'),fs=require('fs')
const logo=fs.readFileSync('causenviq/ui/logo.svg','utf8').replace('<svg ','<svg x="78" y="53" ')
const cyan='#37e5d3',purple='#bcabff',gold='#ffcb76',grey='#b0c3da',white='#f4f9ff'
function t(x,y,s,size=34,col=white,b=400){return '<text x="'+x+'" y="'+y+'" fill="'+col+'" font-family="Inter, sans-serif" font-size="'+size+'" font-weight="'+b+'">'+s+'</text>'}
function box(x,y,w,h,f='#112139'){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="18" fill="'+f+'" stroke="#2e435e"/>'}
let cards=[
['127 seconds apart.','Was the firewall change responsible for the outage?',[
['02:14:05','CR-4022','Firewall rule 14 changes',cyan],['02:16:12','CVQ-101','OSPF adjacency fails',gold],['02:18:00','NET-104','Finance loses connectivity',purple]],'Next check   /   Did rule 14 match the affected traffic?'],
['Remove one record.','Does the same explanation still lead the investigation?',[
['7 / 7','With the earlier firewall incident',7,cyan],['5 / 7','Without INC-8821',5,purple]],'Configuration still ranks first. The score measures evidence weight.'],
['What would change our minds?','A handover for the engineer taking the next shift.',[
['CR-4022','Policy','Compare rule 14 with the last working policy.',cyan],['AUTH-03','Security','Check whether any login succeeded.',purple],['PHY-01','Link health','Look for a brief interruption before 02:22.',gold]],'Review pending   /   No infrastructure changes made.']]
cards.forEach(([title,sub,rows,footer],i)=>{
let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1000"><defs><radialGradient id="g" cx=".93" cy="0" r=".91"><stop stop-color="#1d3357"/><stop offset="1" stop-color="#070e1c"/></radialGradient></defs><rect width="1500" height="1000" fill="url(#g)"/>'+logo+t(195,118,'Causenviq',48,white,700)+t(960,113,'SIMULATED INCIDENT     /     0'+(i+1)+'   OF   03',25,cyan,700)+t(84,268,title,78,white,700)+t(88,335,sub,39,grey)
rows.forEach(([a,b,c,col],j)=>{
let y=406+j*(i===1?208:141)
if(i===1){svg+=box(85,y,1330,186)+t(126,y+75,b,38,white,700)+t(1210,y+79,a,50,col,700);for(let k=0;k<7;k++)svg+=box(127+177*k,y+114,161,31,k<c?col:'#253957')}
else svg+=box(85,y,1330,119)+t(125,y+73,a,35,col,700)+t(388,y+73,b,31,grey)+t(635,y+73,c,32,white,600)
})
svg+=t(88,914,footer,33,cyan,600)+'</svg>'
sharp(Buffer.from(svg)).png().toFile('docs/gallery/Causenviq-0'+(i+1)+'.png')
})
