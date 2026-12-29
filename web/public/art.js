// Generated from ui/CharacterArt.kt so both versions share the same art.
const Ink='#241023'; let c, P;
const moveTo=(x,y)=>P.moveTo(x,y), lineTo=(x,y)=>P.lineTo(x,y), quadraticTo=(a,b,x,y)=>P.quadraticCurveTo(a,b,x,y),
  cubicTo=(...a)=>P.bezierCurveTo(...a);
const path=f=>{const old=P;P=new Path2D();f();const r=P;P=old;return r};
const stroke=(p,w,col)=>{c.lineWidth=w;c.strokeStyle=col;c.stroke(p)};
function shape(col,f){const p=path(f);p.closePath();c.fillStyle=col;c.fill(p);stroke(p,5,Ink)}
function flat(col,f){const p=path(f);c.fillStyle=col;c.fill(p)}
function oval(x,y,rx,ry,col,ink=true){const p=new Path2D();p.ellipse(x,y,rx,ry,0,0,7);c.fillStyle=col;c.fill(p);if(ink)stroke(p,5,Ink)}
function limb(col,w,...a){const p=new Path2D();p.moveTo(a[0],a[1]);a.length===6?p.quadraticCurveTo(a[2],a[3],a[4],a[5]):p.lineTo(a[2],a[3]);stroke(p,w+9,Ink);stroke(p,w,col)}
function mark(w,col,f){if(!f){f=col;col=Ink}stroke(path(f),w,col)}
function eye(x,y,r,look=.3){oval(x,y,r,r,'#fff');oval(x+r*look,y,r*.5,r*.5,Ink,false);oval(x+r*look+r*.16,y-r*.18,r*.16,r*.16,'#fff',false)}
function turn(deg,x,y,f){c.save();c.translate(x,y);c.rotate(deg*Math.PI/180);c.translate(-x,-y);f();c.restore()}
const Wood = '#C98B4EFF'
const WoodDark = '#8F5A2BFF'
const Gold = '#FFC933FF'
const Tan = '#F2C993FF'

function tung(s) {
    limb(Wood, 11, 84, 185, 80, 224); limb(Wood, 11, 116, 185, 122, 224)
    oval(76, 226, 15, 7, WoodDark); oval(128, 226, 15, 7, WoodDark)
    limb(Wood, 11, 66, 120, 40, 140, 48, 168)
    
    shape(Wood, ()=>{
        moveTo(62, 34); lineTo(138, 34); quadraticTo(144, 110, 136, 192)
        quadraticTo(100, 206, 64, 192); quadraticTo(56, 110, 62, 34)
    })
    oval(100, 34, 38, 13, '#E8B878FF'); oval(100, 34, 20, 6, '#C98B4EFF', false)
    mark(3, WoodDark, ()=>{
        moveTo(74, 140); quadraticTo(78, 160, 74, 184); moveTo(92, 150); lineTo(94, 190)
        moveTo(122, 138); quadraticTo(118, 160, 122, 180)
    })
    eye(84, 76, 15); eye(120, 76, 15)
    mark(6, ()=>{ moveTo(68, 56); lineTo(92, 60); moveTo(112, 60); lineTo(136, 56) })
    shape(WoodDark, ()=>{ moveTo(101, 84); lineTo(112, 104); lineTo(97, 104) })
    mark(5, ()=>{ moveTo(82, 118); quadraticTo(104, 132, 124, 114) })
    turn(-20 + s * 95, 136, 124, ()=>{
        shape('#E3A868FF', ()=>{
            moveTo(156, 118); lineTo(163, 40); quadraticTo(174, 26, 185, 40); lineTo(168, 120)
        })
        limb(Wood, 11, 136, 124, 152, 134, 162, 116)
    })
}

function sheru(s) {
    const suit = '#FFFBF2FF'
    const fur = '#EBA43CFF'
    const mane = '#9A4A18FF'
    shape(suit, ()=>{ moveTo(72, 170); lineTo(100, 170); lineTo(94, 222); lineTo(68, 222) })
    shape(suit, ()=>{ moveTo(100, 170); lineTo(130, 170); lineTo(134, 222); lineTo(108, 222) })
    oval(78, 226, 17, 7, Ink); oval(126, 226, 17, 7, Ink)
    limb(suit, 17, 60, 126, 34, 146, 46, 172); oval(47, 178, 10, 10, fur)
    shape(suit, ()=>{
        moveTo(56, 114); quadraticTo(100, 100, 146, 114); lineTo(138, 188); lineTo(64, 188)
    })
    shape('#E9E0CFFF', ()=>{ moveTo(82, 110); lineTo(120, 110); lineTo(101, 160) })
    mark(4, ()=>{ moveTo(101, 160); lineTo(101, 186) })
    oval(108, 170, 2.5, 2.5, Ink, false); oval(108, 180, 2.5, 2.5, Ink, false)
    mark(9, ()=>{ moveTo(80, 112); quadraticTo(101, 152, 122, 112) })
    mark(5, Gold, ()=>{ moveTo(80, 112); quadraticTo(101, 152, 122, 112) })
    oval(101, 138, 8, 8, Gold)
    
    shape(mane, ()=>{
        for (let i=0;i<28;i++) {
            const a = i * Math.PI / 14
            const r = i % 2 == 0 ? 58.0 : 47.0
            const x = (101 + r * Math.cos(a))
            const y = (64 + r * Math.sin(a))
            if (i == 0) moveTo(x, y); else lineTo(x, y)
        }
    })
    oval(70, 32, 11, 11, fur); oval(132, 32, 11, 11, fur)
    oval(101, 66, 37, 38, fur)
    oval(103, 84, 21, 15, '#FFE3B0FF')
    shape(Ink, ()=>{ moveTo(94, 73); lineTo(114, 73); lineTo(104, 82) })
    mark(4, ()=>{ moveTo(104, 82); lineTo(104, 88); quadraticTo(112, 96, 120, 86) })
    
    shape('#2B2540FF', ()=>{ moveTo(66, 50); lineTo(98, 50); quadraticTo(98, 72, 82, 71); quadraticTo(68, 70, 66, 50) })
    shape('#2B2540FF', ()=>{ moveTo(106, 50); lineTo(138, 50); quadraticTo(136, 70, 122, 71); quadraticTo(106, 72, 106, 50) })
    mark(4, Gold, ()=>{ moveTo(64, 49); lineTo(140, 49) })
    mark(3, '#fff', ()=>{ moveTo(74, 62); lineTo(82, 55); moveTo(114, 62); lineTo(122, 55) })
    turn(-s * 70, 142, 126, ()=>{
        limb(suit, 17, 142, 126, 172, 146, 160, 168)
        oval(160, 173, 12, 11, fur)
        mark(5, Gold, ()=>{ moveTo(152, 164); lineTo(169, 164) })
    })
}

function shark(s) {
    const blue = '#4F8FC0FF'
    const shoe = '#2456D6FF'
    function leg(x, foot) {
        limb(blue, 14, x, 170, foot, 212)
        shape(shoe, ()=>{
            moveTo(foot - 11, 208); lineTo(foot + 6, 208); quadraticTo(foot + 10, 216, foot + 25, 218)
            lineTo(foot + 25, 228); lineTo(foot - 12, 228)
        })
        mark(5, '#fff', ()=>{ moveTo(foot - 8, 226); lineTo(foot + 22, 226) })
        mark(3, '#fff', ()=>{ moveTo(foot - 4, 218); quadraticTo(foot + 4, 222, foot + 12, 216) })
    }
    leg(62, 48 - s * 6); leg(94, 92); 
    turn(-s * 55, 126, 172, ()=>{ leg(126, 138) })
    shape(blue, ()=>{ moveTo(40, 130); lineTo(6, 84); lineTo(20, 132); lineTo(4, 172); lineTo(46, 156) })
    shape(blue, ()=>{ moveTo(74, 92); quadraticTo(72, 58, 58, 44); quadraticTo(100, 52, 114, 86) })
    shape(blue, ()=>{
        moveTo(30, 140); quadraticTo(64, 76, 130, 80); quadraticTo(176, 84, 194, 116)
        quadraticTo(180, 128, 168, 132); quadraticTo(174, 146, 150, 162); quadraticTo(84, 200, 30, 140)
    })
    flat('#EAF4FAFF', ()=>{
        moveTo(46, 150); quadraticTo(100, 158, 162, 134); quadraticTo(168, 146, 147, 159)
        quadraticTo(90, 188, 46, 150)
    })
    shape('#7A1B32FF', ()=>{ moveTo(186, 121); quadraticTo(154, 126, 132, 124); quadraticTo(148, 146, 168, 136) })
    flat('#fff', ()=>{
        moveTo(138, 125); lineTo(144, 134); lineTo(149, 126); lineTo(155, 134); lineTo(161, 126)
        lineTo(167, 132); lineTo(172, 124)
    })
    eye(148, 104, 10)
    mark(5, ()=>{ moveTo(136, 90); lineTo(158, 94) })
    mark(4, ()=>{ moveTo(108, 114); lineTo(104, 132); moveTo(98, 114); lineTo(94, 132) })
    shape(blue, ()=>{ moveTo(84, 146); quadraticTo(92, 168, 74, 186); quadraticTo(64, 164, 68, 144) })
}

function ballerina(s) {
    const skin = '#F3C6A0FF'
    const pink = '#FF8FB8FF'
    limb(skin, 10, 96, 168, 94, 220)
    turn(-s * 60, 106, 166, ()=>{
        limb(skin, 10, 106, 166, 142, 176, 128, 206)
        oval(127, 208, 8, 7, pink)
    })
    shape(pink, ()=>{ moveTo(85, 212); lineTo(103, 212); lineTo(97, 232); lineTo(90, 232) })
    limb(skin, 9, 84, 120, 44, 116, 38, 82)
    shape(pink, ()=>{ moveTo(80, 108); lineTo(122, 108); lineTo(116, 154); lineTo(86, 154) })
    shape('#FFC4DAFF', ()=>{
        moveTo(86, 146); quadraticTo(40, 148, 34, 170); quadraticTo(48, 180, 60, 172)
        quadraticTo(74, 186, 88, 175); quadraticTo(101, 188, 114, 175); quadraticTo(130, 186, 142, 172)
        quadraticTo(156, 180, 168, 168); quadraticTo(160, 148, 116, 146)
    })
    turn(s * 60, 118, 120, ()=>{
        limb(skin, 9, 118, 120, 158, 116, 166, 80)
    })
    
    mark(17, ()=>{ moveTo(140, 48); cubicTo(172, 40, 170, 84, 134, 78) })
    mark(8, '#FFF7EAFF', ()=>{ moveTo(140, 48); cubicTo(172, 40, 170, 84, 134, 78) })
    shape('#FFF7EAFF', ()=>{
        moveTo(56, 34); lineTo(146, 34); quadraticTo(144, 100, 112, 104); lineTo(90, 104)
        quadraticTo(58, 100, 56, 34)
    })
    oval(101, 34, 45, 13, '#8A5530FF'); oval(101, 35, 24, 6, '#F6E3C6FF', false)
    mark(4, '#FFFFFFAA', ()=>{
        moveTo(88, 16); quadraticTo(82, 8, 90, 0); moveTo(112, 16); quadraticTo(106, 8, 114, 0)
    })
    eye(86, 66, 9); eye(118, 66, 9)
    mark(3, ()=>{ moveTo(76, 58); lineTo(70, 53); moveTo(128, 58); lineTo(134, 53) })
    oval(76, 80, 6, 4, pink, false); oval(128, 80, 6, 4, pink, false)
    shape('#D81E5BFF', ()=>{ moveTo(94, 82); quadraticTo(102, 78, 111, 82); quadraticTo(102, 94, 94, 82) })
}

function patapim(s) {
    const leaf = '#3F8F3AFF'
    const bark = '#7D5632FF'
    
    function foot(x) {
        shape(Tan, ()=>{ moveTo(x, 200); quadraticTo(x + 20, 200, x + 54, 212); quadraticTo(x + 62, 230, x + 48, 230); lineTo(x - 6, 230) })
        mark(3, ()=>{ moveTo(x + 40, 214); lineTo(x + 38, 222); moveTo(x + 30, 212); lineTo(x + 28, 220) })
    }
    limb(bark, 14, 80, 176, 66, 206); foot(50)
    turn(-s * 40, 116, 176, ()=>{ limb(bark, 14, 116, 176, 124, 206); foot(112) })
    limb(bark, 12, 62, 126, 30, 150, 40, 184); oval(40, 188, 9, 9, Tan)
    shape(bark, ()=>{
        moveTo(64, 96); quadraticTo(52, 150, 66, 188); quadraticTo(100, 200, 132, 188)
        quadraticTo(148, 150, 136, 96)
    })
    mark(3, '#54371DFF', ()=>{ moveTo(80, 150); lineTo(82, 182); moveTo(104, 158); lineTo(104, 188); moveTo(122, 148); lineTo(120, 180) })
    
    shape(leaf, ()=>{
        moveTo(50, 112); quadraticTo(24, 92, 44, 70); quadraticTo(34, 38, 68, 36)
        quadraticTo(82, 6, 108, 24); quadraticTo(142, 10, 146, 44); quadraticTo(174, 58, 156, 84)
        quadraticTo(168, 108, 144, 114)
    })
    mark(4, '#7CC46AFF', ()=>{
        moveTo(64, 52); quadraticTo(72, 44, 82, 50); moveTo(108, 38); quadraticTo(118, 32, 126, 40)
        moveTo(50, 84); quadraticTo(54, 76, 62, 78)
    })
    oval(101, 92, 38, 32, Tan)
    eye(86, 82, 10); eye(114, 82, 10)
    mark(5, ()=>{ moveTo(82, 114); quadraticTo(98, 122, 112, 114) })
    shape('#E59A6BFF', ()=>{
        moveTo(98, 86); quadraticTo(136, 84, 142, 104); quadraticTo(136, 120, 122, 110); quadraticTo(110, 104, 97, 104)
    })
    turn(-s * 90, 138, 126, ()=>{ limb(bark, 12, 138, 126, 172, 146, 162, 180); oval(162, 185, 11, 11, Tan) })
}

function banana(s) {
    const peel = '#FFD43BFF'
    const fur = '#7A4B2AFF'
    limb(fur, 12, 86, 184, 78, 220); limb(fur, 12, 114, 184, 124, 220)
    oval(76, 226, 16, 7, Tan); oval(130, 226, 16, 7, Tan)
    limb(fur, 12, 66, 130, 34, 132, 34, 100); oval(34, 95, 9, 9, Tan)
    shape(peel, ()=>{
        moveTo(90, 26); lineTo(94, 6); lineTo(110, 6); lineTo(112, 26)
        quadraticTo(160, 70, 144, 150); quadraticTo(134, 196, 100, 200)
        quadraticTo(66, 196, 58, 150); quadraticTo(44, 70, 90, 26)
    })
    flat('#6B4A12FF', ()=>{ moveTo(94, 5); lineTo(110, 5); lineTo(111, 14); lineTo(93, 14) })
    oval(64, 80, 11, 13, fur); oval(140, 80, 11, 13, fur)
    oval(102, 80, 35, 36, fur)
    oval(90, 74, 15, 17, Tan, false); oval(115, 74, 15, 17, Tan, false); oval(103, 96, 23, 15, Tan, false)
    eye(91, 74, 9); eye(116, 74, 9)
    oval(100, 90, 2, 2, Ink, false); oval(108, 90, 2, 2, Ink, false)
    shape('#fff', ()=>{ moveTo(88, 98); quadraticTo(104, 102, 120, 96); quadraticTo(106, 114, 88, 98) })
    
    shape(peel, ()=>{ moveTo(60, 124); quadraticTo(34, 140, 28, 176); quadraticTo(62, 174, 84, 134) })
    shape(peel, ()=>{ moveTo(144, 124); quadraticTo(168, 142, 172, 178); quadraticTo(140, 174, 118, 134) })
    mark(3, '#C99A12FF', ()=>{ moveTo(90, 146); lineTo(92, 188); moveTo(112, 146); lineTo(110, 188) })
    turn(s * 85, 136, 124, ()=>{
        limb(fur, 12, 136, 124, 172, 122, 168, 86); oval(168, 80, 11, 11, Tan)
    })
}

function lirili(s) {
    const cactus = '#55A868FF'
    const dark = '#2F7043FF'
    function leg(x) {
        shape(cactus, ()=>{ moveTo(x - 14, 166); lineTo(x + 14, 166); lineTo(x + 14, 218); lineTo(x - 14, 218) })
        shape('#B06A34FF', ()=>{ moveTo(x - 19, 220); lineTo(x + 24, 220); lineTo(x + 24, 230); lineTo(x - 19, 230) })
        mark(6, '#B06A34FF', ()=>{ moveTo(x - 12, 216); quadraticTo(x + 4, 200, x + 16, 216) })
    }
    leg(66); leg(116)
    limb(cactus, 17, 52, 134, 22, 134, 22, 100)
    shape(cactus, ()=>{
        moveTo(48, 180); lineTo(48, 78); quadraticTo(50, 18, 94, 18)
        quadraticTo(138, 18, 138, 78); lineTo(138, 180)
    })
    mark(3, dark, ()=>{ moveTo(70, 118); lineTo(70, 172); moveTo(93, 136); lineTo(93, 172); moveTo(116, 126); lineTo(116, 172) })
    mark(3, '#fff', ()=>{
        for (const [x,y] of [[60,140], [82,128], [104,156], [126,142], [80,162], [82,32], [112,34]]) {
            moveTo(x - 4, y - 3); lineTo(x + 4, y + 3); moveTo(x + 4, y - 3); lineTo(x - 4, y + 3)
        }
    })
    
    for (const [x,y] of [[82,14], [106,14], [94,5], [94,22]]) oval(x, y, 8, 7, '#FF6FA3FF')
    oval(94, 14, 5, 5, Gold, false)
    
    shape('#7CC58BFF', ()=>{ moveTo(62, 58); quadraticTo(18, 34, 20, 76); quadraticTo(26, 112, 62, 92) })
    eye(90, 66, 11); eye(120, 66, 11)
    mark(5, ()=>{ moveTo(78, 50); lineTo(98, 54); moveTo(112, 54); lineTo(130, 50) })
    turn(-s * 65, 116, 88, ()=>{
        limb(cactus, 19, 114, 90, 176, 92, 164, 140)
        mark(3, dark, ()=>{ moveTo(136, 86); lineTo(134, 102); moveTo(152, 94); lineTo(144, 106); moveTo(170, 112); lineTo(156, 116) })
    })
    shape('#fff', ()=>{ moveTo(106, 102); quadraticTo(120, 122, 136, 114); quadraticTo(124, 108, 120, 98) })
}

function chai(s) {
    const steel = '#B9C4CEFF'
    const lungi = '#2D6CDFFF'
    limb('#9C6239FF', 10, 84, 196, 82, 222); limb('#9C6239FF', 10, 116, 196, 118, 222)
    oval(80, 227, 15, 6, '#6B3E1EFF'); oval(122, 227, 15, 6, '#6B3E1EFF')
    shape(lungi, ()=>{ moveTo(64, 164); lineTo(136, 164); lineTo(144, 208); lineTo(56, 208) })
    mark(3, '#BFD5FFFF', ()=>{
        moveTo(62, 180); lineTo(139, 180); moveTo(59, 194); lineTo(141, 194)
        moveTo(84, 167); lineTo(80, 205); moveTo(114, 167); lineTo(118, 205)
    })
    limb(steel, 10, 50, 126, 18, 140, 34, 166)
    
    mark(15, ()=>{ moveTo(58, 62); cubicTo(58, 2, 142, 2, 142, 62) })
    mark(6, '#5B4636FF', ()=>{ moveTo(58, 62); cubicTo(58, 2, 142, 2, 142, 62) })
    
    shape(steel, ()=>{ moveTo(142, 122); quadraticTo(164, 112, 170, 72); lineTo(190, 72); quadraticTo(190, 136, 140, 154) })
    shape(steel, ()=>{
        moveTo(66, 62); lineTo(134, 62); quadraticTo(166, 122, 142, 172); lineTo(58, 172); quadraticTo(34, 122, 66, 62)
    })
    flat('#DFE7EDFF', ()=>{ moveTo(70, 72); lineTo(80, 72); quadraticTo(58, 120, 66, 160); quadraticTo(48, 120, 70, 72) })
    oval(100, 60, 37, 9, '#93A1AEFF'); oval(100, 47, 8, 7, '#D81E5BFF')
    eye(88, 98, 13); eye(122, 98, 13)
    mark(7, ()=>{ moveTo(72, 80); lineTo(98, 87); moveTo(112, 87); lineTo(138, 80) })
    
    shape(Ink, ()=>{
        moveTo(105, 118); quadraticTo(130, 112, 140, 128); quadraticTo(150, 128, 150, 116)
        quadraticTo(158, 142, 134, 142); quadraticTo(114, 142, 105, 130)
        quadraticTo(96, 142, 76, 142); quadraticTo(52, 142, 60, 116); quadraticTo(60, 128, 70, 128)
        quadraticTo(80, 112, 105, 118)
    })
    mark(4, ()=>{ moveTo(94, 152); quadraticTo(106, 158, 118, 150) })
    turn(-s * 80, 140, 146, ()=>{
        limb(steel, 10, 142, 146, 172, 156, 162, 180)
        shape('#B5651DCC', ()=>{ moveTo(150, 172); lineTo(178, 172); lineTo(173, 204); lineTo(155, 204) })
        mark(4, '#F1D3A8FF', ()=>{ moveTo(153, 177); lineTo(175, 177) })
    })
}

const DRAW={tung,sheru,tralalero:shark,ballerina,patapim,banana,lirili,chai};
/** Draws a character on its 200x240 stage at the context's current position and scale. */
export function drawAt(ctx,id,swing=0,bob=0){
  const old=c;c=ctx;c.save();c.lineCap=c.lineJoin='round';
  c.translate(100,230);c.scale(1-bob*.012,1+bob*.018);c.translate(-100,-230);DRAW[id](swing);c.restore();c=old;
}
export function drawMeme(canvas,id,{left=false,swing=0,bob=0}={}){
  const w=canvas.clientWidth*devicePixelRatio|0; if(!w)return;
  // Extra room round the 200x240 stage so swings aren't cut off.
  const k=w/280; if(canvas.width!==w||canvas.height!==w){canvas.width=w;canvas.height=w}
  const x=canvas.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,w);
  x.setTransform(k,0,0,k,40*k,36*k); if(left){x.translate(200,0);x.scale(-1,1)}
  x.fillStyle='#0004';x.beginPath();x.ellipse(100,230,65,8,0,0,7);x.fill();
  drawAt(x,id,swing,bob);
}
