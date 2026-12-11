//=========This code for "Procedural weather and lighting effects"=========
window.DGA_FXEngine = (function () {
  "use strict";
  const weather = new Map(), lights = new Map();
  //=========This code for "Register procedural Fireworks weather preset"=========
  const weatherIds = ["rain_light","rain_heavy","storm_slash","snow_gentle","blizzard","dust_motes","fireflies","embers_rising","ash_fall","autumn_leaves","cherry_blossoms","mist_fog","sandstorm","arcane_sparks","rune_motes","underwater_bubbles","starfield_drift","meteor_shower","poison_spores","frost_crystals","shadow_wisps","smoke_plume","holy_feathers","matrix_glyphs","fireworks"];
  //=========This code for "Register procedural Fireworks weather preset"=========
  const lightIds = ["lightning_strike","lightning_sheet","lightning_chain","sun_flare","sun_god_rays","moonlight_beam","spotlight_sweep","spotlight_top","candle_flicker","torch_blaze","campfire_glow","arcane_aura","holy_radiance","divine_halo","shadow_vignette","eclipse_corona","neon_pulse","electric_arc","plasma_core","prism_rainbow","shimmer_diagonal","shimmer_vertical","lava_underglow","frost_glimmer","emerald_mist_glow","crimson_alarm","starlight_twinkle","portal_vortex","heat_shimmer","lantern_sway","laser_scan","aurora_borealis"];
  const label = (id)=>id.split("_").map((s)=>s[0].toUpperCase()+s.slice(1)).join(" ");
  const clamp=(x,min,max,def)=>{const n=Number(x);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):def;};
  //=========This code for "Extensible procedural base patterns"=========
  const patterns=new Map();
  const patternRange=(key,label,def,min,max,step=1)=>({key,label,type:"range",default:def,min,max,step});
  const patternColor=(key,label,def)=>({key,label,type:"color",default:def});
  const patternSelect=(key,label,def,options)=>({key,label,type:"select",default:def,options});
  const patternOpacity=(n)=>patternRange("opacity","Opacity",n,.05,1,.05);
  function registerCustomPattern(id,name,schema,renderFn,defaults={}){
    if(typeof id!=="string" || !/^[a-z][a-z0-9_-]*$/.test(id) || !Array.isArray(schema) || typeof renderFn!=="function")throw new Error("Provide a lowercase pattern ID, schema, and render function.");
    const descriptors=schema.map(item=>({...item})),base={};descriptors.forEach(item=>{if(item.key && item.default!==undefined)base[item.key]=item.default;});patterns.set(id,{id,label:name || id,schema:descriptors,defaults:{...base,...defaults},render:renderFn});
  }
  function getPatternPresets(){return Array.from(patterns.values(),({id,label})=>({id,label}));}
  function getPatternDefinition(id){const def=patterns.get(id);return def?{...def,schema:def.schema.map(item=>({...item})),defaults:{...def.defaults}}:null;}
  function renderPattern(ctx,w,h,id,config){const def=patterns.get(id);if(!def)return;const cfg={...def.defaults,...(config || {})};ctx.save();try{ctx.globalAlpha*=clamp(cfg.opacity,0,1,def.defaults.opacity ?? .35);def.render(ctx,w,h,cfg);}finally{ctx.restore();}}
  const R=patternRange,C=patternColor,S=patternSelect,O=patternOpacity;
  registerCustomPattern("diagonal_stripes","Diagonal Stripes",[C("color","Color","#d4a359"),C("secondary_color","Secondary Color","#0f172a"),R("stripe_width","Stripe Width",14,2,80),R("spacing","Spacing",36,6,160),R("angle","Angle",45,-90,90),O(.35)],(c,w,h,p)=>{const d=Math.hypot(w,h),spacing=clamp(p.spacing,6,160,36);c.fillStyle=p.secondary_color;c.fillRect(0,0,w,h);c.translate(w/2,h/2);c.rotate(clamp(p.angle,-90,90,45)*Math.PI/180);c.fillStyle=p.color;for(let x=-d;x<d;x+=spacing)c.fillRect(x,-d,clamp(p.stripe_width,2,80,14),d*2);});
  registerCustomPattern("crosshatch_grid","Crosshatch & Grid",[C("color","Color","#38bdf8"),R("cols","Columns",8,2,32),R("rows","Rows",12,2,40),R("line_width","Line Width",2,1,16),S("line_style","Line Style","solid",["solid","dashed"]),O(.3)],(c,w,h,p)=>{const cols=Math.round(clamp(p.cols,2,32,8)),rows=Math.round(clamp(p.rows,2,40,12));c.strokeStyle=p.color;c.lineWidth=clamp(p.line_width,1,16,2);c.setLineDash(p.line_style==="dashed"?[8,6]:[]);c.beginPath();for(let i=0;i<=cols;i++){c.moveTo(i*w/cols,0);c.lineTo(i*w/cols,h);}for(let i=0;i<=rows;i++){c.moveTo(0,i*h/rows);c.lineTo(w,i*h/rows);}c.stroke();});
  registerCustomPattern("polka_dots","Polka & Halftone Dots",[C("color","Color","#f8fafc"),R("radius","Radius",8,2,45),R("spacing","Spacing",36,10,140),S("layout","Layout","staggered",["staggered","grid"]),{key:"ring_only",label:"Rings Only",type:"checkbox",default:false},O(.3)],(c,w,h,p)=>{const s=clamp(p.spacing,10,140,36),r=clamp(p.radius,2,45,8);c.fillStyle=c.strokeStyle=p.color;for(let y=0,row=0;y<h+r;y+=s,row++)for(let x=(p.layout==="staggered" && row%2?s/2:0);x<w+r;x+=s){c.beginPath();c.arc(x,y,r,0,Math.PI*2);p.ring_only?c.stroke():c.fill();}});
  registerCustomPattern("concentric_rings","Concentric Circles",[C("color","Color","#d4a359"),C("secondary_color","Secondary Color","#38bdf8"),R("ring_count","Ring Count",7,2,24),R("line_width","Line Width",4,1,24),R("center_x","Center X %",50,0,100),R("center_y","Center Y %",50,0,100),O(.35)],(c,w,h,p)=>{const n=Math.round(clamp(p.ring_count,2,24,7)),x=w*clamp(p.center_x,0,100,50)/100,y=h*clamp(p.center_y,0,100,50)/100,r=Math.hypot(w,h);c.lineWidth=clamp(p.line_width,1,24,4);for(let i=1;i<=n;i++){c.strokeStyle=i%2?p.color:p.secondary_color;c.beginPath();c.arc(x,y,i*r/n,0,Math.PI*2);c.stroke();}});
  registerCustomPattern("hex_honeycomb","Hexagon Honeycomb",[C("color","Color","#38bdf8"),C("fill_color","Fill Color","#0f172a"),{key:"fill_enabled",label:"Fill Enabled",type:"checkbox",default:false},R("hex_size","Hex Size",34,12,100),R("line_width","Line Width",2,1,12),O(.35)],(c,w,h,p)=>{const r=clamp(p.hex_size,12,100,34),dx=r*1.5,dy=Math.sqrt(3)*r;c.strokeStyle=p.color;c.fillStyle=p.fill_color;c.lineWidth=clamp(p.line_width,1,12,2);for(let x=0,col=0;x<w+r;x+=dx,col++)for(let y=(col%2?dy/2:0);y<h+r;y+=dy){c.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3,px=x+r*Math.cos(a),py=y+r*Math.sin(a);i?c.lineTo(px,py):c.moveTo(px,py);}c.closePath();if(p.fill_enabled)c.fill();c.stroke();}});
  registerCustomPattern("harlequin_diamonds","Harlequin Diamonds",[C("color","Color","#d4a359"),C("secondary_color","Secondary Color","#1e293b"),R("diamond_w","Diamond Width",64,16,200),R("diamond_h","Diamond Height",96,16,240),R("border_width","Border Width",1,0,10),O(.4)],(c,w,h,p)=>{const dw=clamp(p.diamond_w,16,200,64),dh=clamp(p.diamond_h,16,240,96);const border=clamp(p.border_width,0,10,1);if(border>0)c.lineWidth=border;c.strokeStyle=p.secondary_color;for(let y=-dh,row=0;y<h+dh;y+=dh/2,row++)for(let x=-dw+(row%2?dw/2:0),col=0;x<w+dw;x+=dw,col++){c.beginPath();c.moveTo(x,y-dh/2);c.lineTo(x+dw/2,y);c.lineTo(x,y+dh/2);c.lineTo(x-dw/2,y);c.closePath();c.fillStyle=(row+col)%2?p.color:p.secondary_color;c.fill();if(border>0)c.stroke();}});
  registerCustomPattern("sunburst_rays","Sunburst Rays",[C("color","Color","#f59e0b"),R("ray_count","Ray Count",16,4,48),R("center_x","Center X %",50,0,100),R("center_y","Center Y %",50,0,100),R("rotation","Rotation",0,0,360),R("inner_radius","Inner Radius",24,0,180),O(.3)],(c,w,h,p)=>{const n=Math.round(clamp(p.ray_count,4,48,16)),x=w*clamp(p.center_x,0,100,50)/100,y=h*clamp(p.center_y,0,100,50)/100,inner=clamp(p.inner_radius,0,180,24),outer=Math.hypot(w,h)*2,a0=clamp(p.rotation,0,360,0)*Math.PI/180;c.fillStyle=p.color;for(let i=0;i<n;i++){const a=a0+i*Math.PI*2/n,b=a+Math.PI/n;c.beginPath();c.moveTo(x+Math.cos(a)*inner,y+Math.sin(a)*inner);c.lineTo(x+Math.cos(a)*outer,y+Math.sin(a)*outer);c.lineTo(x+Math.cos(b)*outer,y+Math.sin(b)*outer);c.lineTo(x+Math.cos(b)*inner,y+Math.sin(b)*inner);c.closePath();c.fill();}});
  registerCustomPattern("art_deco_scales","Art Deco Scales",[C("color","Color","#d4a359"),C("fill_color","Fill Color","#1e293b"),R("scale_radius","Scale Radius",38,14,110),R("rings","Rings",3,1,6),R("line_width","Line Width",2,1,10),O(.4)],(c,w,h,p)=>{const r=clamp(p.scale_radius,14,110,38),n=Math.round(clamp(p.rings,1,6,3));c.strokeStyle=p.color;c.fillStyle=p.fill_color;c.lineWidth=clamp(p.line_width,1,10,2);for(let y=0,row=0;y<h+r;y+=r,row++)for(let x=(row%2?r:0);x<w+r;x+=r*2){c.beginPath();c.arc(x,y,r,Math.PI,0);c.lineTo(x+r,y+r);c.lineTo(x-r,y+r);c.closePath();c.fill();for(let j=1;j<=n;j++){c.beginPath();c.arc(x,y,r*j/n,Math.PI,0);c.stroke();}}});
  registerCustomPattern("chevron_waves","Chevron Waves",[C("color","Color","#38bdf8"),R("wave_width","Wave Width",56,16,180),R("wave_height","Wave Height",24,6,100),R("row_spacing","Row Spacing",38,10,140),R("line_width","Line Width",3,1,16),O(.35)],(c,w,h,p)=>{const ww=clamp(p.wave_width,16,180,56),wh=clamp(p.wave_height,6,100,24),gap=clamp(p.row_spacing,10,140,38);c.strokeStyle=p.color;c.lineWidth=clamp(p.line_width,1,16,3);for(let y=-wh;y<h+wh;y+=gap){c.beginPath();for(let x=0,i=0;x<w+ww;x+=ww/2,i++)i?c.lineTo(x,y+(i%2?wh:0)):c.moveTo(x,y);c.stroke();}});
  registerCustomPattern("woven_linen","Woven Linen Texture",[C("color","Color","#e2e8f0"),C("secondary_color","Secondary Color","#94a3b8"),R("density","Density",10,4,40),R("thread_width","Thread Width",2,1,10),O(.2)],(c,w,h,p)=>{const d=clamp(p.density,4,40,10);c.lineWidth=clamp(p.thread_width,1,10,2);c.strokeStyle=p.color;c.beginPath();for(let x=0;x<w;x+=d){c.moveTo(x,0);c.lineTo(x,h);}c.stroke();c.strokeStyle=p.secondary_color;c.beginPath();for(let y=0;y<h;y+=d){c.moveTo(0,y);c.lineTo(w,y);}c.stroke();});
  //=========This code for "Four configurable seamless procedural patterns"=========
  registerCustomPattern("interlocking_links","Interlocking Links (Diagonal)",[
    C("color","Color","#000000"),C("secondary_color","Secondary Color","#ffffff"),R("size","Size",80,40,200,2),R("thickness","Thickness",34,10,60),O(1)
  ],(c,w,h,p)=>{
    const s=clamp(p.size,40,200,80),t=clamp(p.thickness,10,60,34),margin=s+2*t;
    c.fillStyle=p.secondary_color;c.fillRect(0,0,w,h);c.strokeStyle=p.color;c.lineWidth=t;c.beginPath();
    // Parallel diagonal tracks repeat across every tile boundary.
    for(let d=-h-margin;d<w+margin;d+=s){c.moveTo(d,h+margin);c.lineTo(d+h+2*margin,-margin);}c.stroke();
    // Draw nodes beyond the viewport as well, so clipped edge halves wrap naturally.
    for(let y=-s;y<h+margin;y+=s/2)for(let x=-s;x<w+margin;x+=s/2){const col=Math.round(x/(s/2)),row=Math.round(y/(s/2));if(((col-row)%2+2)%2)continue;for(const [radius,color] of [[t*.95,p.color],[t*.52,p.secondary_color],[t*.22,p.color]]){c.fillStyle=color;c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill();}}
  });
  registerCustomPattern("pleated_chevron_3d","3D Pleated Chevron Zigzag",[
    C("color1","Color 1","#3b82f6"),C("color2","Color 2","#d97706"),R("width","Width",60,20,160),R("height","Height",70,20,160),R("zigzag","Zigzag",20,5,60),R("shadow","Shadow",30,0,100,5),O(1)
  ],(c,w,h,p)=>{
    const cw=clamp(p.width,20,160,60),ch=clamp(p.height,20,160,70),z=clamp(p.zigzag,5,60,20),shade=clamp(p.shadow,0,100,30);
    for(let row=-2,y=-2*ch;y<h+ch;row++,y+=ch)for(let x=0;x<w+cw;x+=cw){const mid=x+cw/2,right=x+cw,bottom=y+ch;
      c.beginPath();c.moveTo(x,y+z);c.lineTo(mid,y);c.lineTo(right,y+z);c.lineTo(right,bottom+z);c.lineTo(mid,bottom);c.lineTo(x,bottom+z);c.closePath();c.fillStyle=((row%2)+2)%2?p.color2:p.color1;c.fill();
      c.beginPath();c.moveTo(x,y+z);c.lineTo(mid,y);c.lineTo(mid,bottom);c.lineTo(x,bottom+z);c.closePath();c.fillStyle="rgba(255,255,255,"+(shade/400)+")";c.fill();
      c.beginPath();c.moveTo(mid,y);c.lineTo(right,y+z);c.lineTo(right,bottom+z);c.lineTo(mid,bottom);c.closePath();c.fillStyle="rgba(0,0,0,"+(shade/200)+")";c.fill();
      c.beginPath();c.moveTo(x,y+z);c.lineTo(x,bottom+z);c.moveTo(mid,y);c.lineTo(mid,bottom);c.strokeStyle="rgba(0,0,0,0.15)";c.lineWidth=1;c.stroke();
    }
  });
  registerCustomPattern("eye_of_the_wave","Eye of the Wave (Undulating)",[
    C("color","Color","#cc2a41"),C("secondary_color","Secondary Color","#351330"),R("size","Size",100,50,250,2),R("waves","Waves",3,1,6),R("eye_size","Eye Size",18,10,50),O(1)
  ],(c,w,h,p)=>{
    const s=clamp(p.size,50,250,100),lanes=Math.round(clamp(p.waves,1,6,3)),eye=clamp(p.eye_size,10,50,18),extent=Math.hypot(w,h)*2+s;
    c.fillStyle=p.secondary_color;c.fillRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.rotate(Math.PI/4);c.strokeStyle=p.color;
    // A periodic sine wave repeats by s along each lane; neighboring lanes are offset by s.
    for(let lane=Math.floor(-extent/s)-1;lane<=Math.ceil(extent/s)+1;lane++)for(let j=0;j<5;j++){const y=lane*s+(j-2)*s/(lanes+4),amplitude=s*.18;c.lineWidth=Math.max(1,s*(.025+j*.008));c.beginPath();for(let x=-extent;x<=extent+s/24;x+=s/24){const yy=y+Math.sin(2*Math.PI*x/s)*amplitude;if(x===-extent)c.moveTo(x,yy);else c.lineTo(x,yy);}c.stroke();}
    for(let row=Math.floor(-extent/s)-1;row<=Math.ceil(extent/s)+1;row++)for(let col=Math.floor(-extent/s)-1;col<=Math.ceil(extent/s)+1;col++)for(const offset of [.25,.75]){const x=(col+offset)*s,y=(row+offset)*s;c.fillStyle=p.color;c.beginPath();c.arc(x,y,eye*1.5,0,Math.PI*2);c.fill();c.fillStyle=p.secondary_color;c.beginPath();c.arc(x,y,eye*.7,0,Math.PI*2);c.fill();}c.restore();
  });
  registerCustomPattern("split_circles","Split Circles Offset Grid",[
    C("color1","Color 1","#5c3a21"),C("color2","Color 2","#f5f5f5"),C("bg_color","Background Color","#dbebaf"),R("diameter","Diameter",36,10,100),R("spacing","Spacing",50,15,150),R("angle","Angle",135,0,360,5),R("border_width","Border Width",2,0,8),O(1)
  ],(c,w,h,p)=>{
    const radius=clamp(p.diameter,10,100,36)/2,spacing=clamp(p.spacing,15,150,50),angle=clamp(p.angle,0,360,135)*Math.PI/180,border=clamp(p.border_width,0,8,2),extra=radius+border;
    c.fillStyle=p.bg_color;c.fillRect(0,0,w,h);for(let row=Math.floor(-extra/spacing)-1;row<=Math.ceil((h+extra)/spacing);row++){const y=row*spacing,offset=((row%2)+2)%2===0?spacing/2:0;for(let x=-spacing+offset;x<=w+extra+spacing;x+=spacing){c.save();c.translate(x,y);c.rotate(angle);c.beginPath();c.arc(0,0,radius,0,Math.PI);c.closePath();c.fillStyle=p.color1;c.fill();c.beginPath();c.arc(0,0,radius,Math.PI,2*Math.PI);c.closePath();c.fillStyle=p.color2;c.fill();if(border>0){c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.strokeStyle=p.color1;c.lineWidth=border;c.stroke();}c.restore();}}
  });
  registerCustomPattern("undershadow_glow","Undershadow / Feathered Glow",[
    C("color","Color","#b45309"),
    C("edge_color","Edge Color","#000000"),
    R("reach","Reach %",85,10,100,5),
    R("core_position","Core Position %",22,0,100,2),
    R("edge_brightness","Edge Brightness",-40,-100,100,5),
    R("horizontal_fade","End Feather %",35,0,50,5),
    S("direction","Direction","down",["down","up","center","right","left"]),
    O(.85)
  ],(c,w,h,p)=>{
    const cw=Math.max(1,Math.ceil(w)),ch=Math.max(1,Math.ceil(h));
    const tmp=document.createElement("canvas");tmp.width=cw;tmp.height=ch;
    const g=tmp.getContext("2d");
    const reach=clamp(p.reach,10,100,85)/100,core=clamp(p.core_position,0,100,22)/100;
    const edgeB=clamp(p.edge_brightness,-100,100,-40),fade=clamp(p.horizontal_fade,0,50,35)/100;
    const dir=p.direction||"down",horiz=dir==="left"||dir==="right";
    const x0=dir==="left"?cw:0,y0=dir==="up"?ch:0,x1=horiz?(dir==="left"?0:cw):0,y1=horiz?0:(dir==="up"?0:ch);
    const grad=g.createLinearGradient(x0,y0,x1,y1);
    const toRgba=(hex,a)=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(hex||"").trim());if(!m)return hex||`rgba(0,0,0,${a})`;const n=parseInt(m[1],16);return `rgba(${(n>>16)&255},${(n>>8)&255},${n&255},${a})`;};
    const edgeA=edgeB<0?Math.min(0.92,Math.abs(edgeB)/100):edgeB>0?Math.min(0.75,edgeB/100):0;
    const edgeStopColor=edgeB>0?toRgba("#ffffff",edgeA):toRgba(p.edge_color||"#000000",edgeA);
    if(dir==="center"){
      const half=reach/2,start=Math.max(0,0.5-half),end=Math.min(1,0.5+half);
      grad.addColorStop(0,edgeStopColor);
      if(start>0.01)grad.addColorStop(start,toRgba(p.color,0.12));
      grad.addColorStop(0.5,p.color);
      if(end<0.99)grad.addColorStop(end,toRgba(p.color,0.12));
      grad.addColorStop(1,edgeStopColor);
    }else{
      const cPos=Math.max(0.02,Math.min(0.9,core)),end=Math.max(cPos+0.05,Math.min(1,cPos+reach*(1-cPos)));
      grad.addColorStop(0,toRgba(p.color,0.15));
      grad.addColorStop(cPos,p.color);
      grad.addColorStop((cPos+end)/2,toRgba(p.color,0.45));
      if(end<0.99)grad.addColorStop(end,edgeStopColor);
      grad.addColorStop(1,edgeStopColor);
    }
    g.fillStyle=grad;g.fillRect(0,0,cw,ch);
    if(fade>0){
      g.globalCompositeOperation="destination-in";
      const mask=horiz?g.createLinearGradient(0,0,0,ch):g.createLinearGradient(0,0,cw,0);
      mask.addColorStop(0,"rgba(0,0,0,0)");mask.addColorStop(fade,"rgba(0,0,0,1)");
      mask.addColorStop(1-fade,"rgba(0,0,0,1)");mask.addColorStop(1,"rgba(0,0,0,0)");
      g.fillStyle=mask;g.fillRect(0,0,cw,ch);
    }
    c.drawImage(tmp,0,0,w,h);
  });
  //=========This code for "Four configurable seamless procedural patterns"=========
  //=========This code for "Extensible procedural base patterns"=========
  const hash=(s)=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
  const rand=(seed,n)=>{let x=(seed+Math.imul(n+1,0x9e3779b1))>>>0;x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;x=Math.imul(x,0x846ca68b);x^=x>>>16;return (x>>>0)/4294967296;};
  const mod=(n,m)=>((n%m)+m)%m;
//=========This code for "Schema-driven particle rendering with Embers core ratio and family parameters"=========
  function particle(ctx,x,y,size,shape,color,secondary,angle,t,cfg){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=color;ctx.strokeStyle=color;
    const ringW=clamp(cfg?.ring_width,0.1,1.0,0.3);
    ctx.lineWidth=Math.max(1,size*ringW);ctx.beginPath();
    if(shape==="streak"){const len=clamp(cfg?.streak_length,1,8,2);ctx.moveTo(0,-size*len);ctx.lineTo(0,size*len);ctx.stroke();}
    else if(shape==="ring"){ctx.arc(0,0,size,0,Math.PI*2);ctx.stroke();}
    else if(shape==="leaf"){ctx.ellipse(0,0,size,size*.48,t,0,Math.PI*2);ctx.fill();}
    else if(shape==="flake" || shape==="spark" || shape==="star") {const arms=shape==="flake"?6:4;for(let i=0;i<arms;i++){const a=i*Math.PI*2/arms;ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*size,Math.sin(a)*size);}ctx.stroke();}
    else if(shape==="ember"){
      const haloAlpha=clamp(cfg?.halo_alpha,10,100,100)/100;
      const coreRatio=clamp(cfg?.core_ratio,10,95,40)/100;
      const prevAlpha=ctx.globalAlpha;
      ctx.globalAlpha=prevAlpha*haloAlpha;
      ctx.arc(0,0,size,0,Math.PI*2);ctx.fill();
      if(secondary){
        ctx.globalAlpha=prevAlpha;
        ctx.fillStyle=secondary;
        ctx.beginPath();ctx.arc(0,0,size*coreRatio,0,Math.PI*2);ctx.fill();
      }
    }
    else {ctx.arc(0,0,size,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }
  //=========This code for "Deterministic procedural Fireworks renderer with random color and multi-direction launch"=========
  function renderFireworks(ctx, w, h, c, t, seed) {
    const speed = clamp(c.speed, 5, 300, 100);
    const sparkCount = Math.round(clamp(c.count, 12, 150, 48));
    const burstCount = Math.round(clamp(c.burst_count, 1, 10, 4));
    const size = clamp(c.size, 1, 20, 3.5);
    const trailLen = clamp(c.trail_length, 1, 12, 4);
    const gravity = clamp(c.gravity, 0, 100, 35);
    const twinkle = clamp(c.twinkle, 0, 100, 60) / 100;
    const primaryColor = c.color || "#ff4d6d";
    const coreColor = c.secondary_color || "#ffffff";
    const dirMode = c.launch_direction || "bottom";
    const useRandomColor = c.random_color === true;
    const cycleDur = 2.2 / (speed / 100);
    const baseAlpha = ctx.globalAlpha;

    ctx.save();
    ctx.lineCap = "round";

    for (let b = 0; b < burstCount; b++) {
      const rawCycle = (t / cycleDur) + (b / burstCount) + rand(seed, b * 7) * 0.18;
      const cycleIdx = Math.floor(rawCycle);
      const p = mod(rawCycle, 1);

      const shellBase = b * 19 + cycleIdx * 31;
      const rocketColor = useRandomColor
        ? ("hsl(" + Math.floor(rand(seed, shellBase + 7) * 360) + ", 95%, 62%)")
        : primaryColor;
      const dirs = ["bottom", "top", "left", "right"];
      const dir = dirMode === "mixed" ? dirs[Math.floor(rand(seed, shellBase + 4) * 4) % 4] : dirMode;

      let launchX, launchY, targetX, targetY;
      if (dir === "top") {
        launchX = w * (0.2 + 0.6 * rand(seed, shellBase + 1));
        launchY = 0;
        targetX = w * (0.18 + 0.64 * rand(seed, shellBase + 2));
        targetY = h * (0.40 + 0.44 * rand(seed, shellBase + 3));
      } else if (dir === "left") {
        launchX = 0;
        launchY = h * (0.2 + 0.6 * rand(seed, shellBase + 1));
        targetX = w * (0.38 + 0.46 * rand(seed, shellBase + 2));
        targetY = h * (0.16 + 0.56 * rand(seed, shellBase + 3));
      } else if (dir === "right") {
        launchX = w;
        launchY = h * (0.2 + 0.6 * rand(seed, shellBase + 1));
        targetX = w * (0.16 + 0.46 * rand(seed, shellBase + 2));
        targetY = h * (0.16 + 0.56 * rand(seed, shellBase + 3));
      } else {
        launchX = w * (0.2 + 0.6 * rand(seed, shellBase + 1));
        launchY = h;
        targetX = w * (0.18 + 0.64 * rand(seed, shellBase + 2));
        targetY = h * (0.16 + 0.44 * rand(seed, shellBase + 3));
      }
      const maxRadius = Math.min(w, h) * (0.22 + 0.14 * rand(seed, b * 11 + cycleIdx * 17));

      if (p < 0.28) {
        const u = 1 - Math.pow(1 - (p / 0.28), 2);
        const hx = launchX + (targetX - launchX) * u;
        const hy = launchY + (targetY - launchY) * u;
        const prevP = Math.max(0, (p - 0.045) / 0.28);
        const prevU = 1 - Math.pow(1 - prevP, 2);
        const tx = launchX + (targetX - launchX) * prevU;
        const ty = launchY + (targetY - launchY) * prevU;

        ctx.globalAlpha = baseAlpha * 0.85;
        ctx.strokeStyle = rocketColor;
        ctx.lineWidth = Math.max(1.2, size * 0.7);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        ctx.globalAlpha = baseAlpha * 0.9;
        ctx.fillStyle = rocketColor;
        ctx.beginPath();
        ctx.arc(hx, hy, size * 1.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = baseAlpha;
        ctx.fillStyle = coreColor;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(1, size * 0.5), 0, Math.PI * 2);
        ctx.fill();
      } else {
        const burstT = (p - 0.28) / 0.72;
        if (burstT < 0.18) {
          const flashR = maxRadius * (0.18 + 0.35 * (burstT / 0.18));
          const flashGrad = ctx.createRadialGradient(targetX, targetY, 0, targetX, targetY, flashR);
          flashGrad.addColorStop(0, coreColor);
          flashGrad.addColorStop(0.45, rocketColor);
          flashGrad.addColorStop(1, "transparent");
          ctx.globalAlpha = baseAlpha * (1 - burstT / 0.18) * 0.85;
          ctx.fillStyle = flashGrad;
          ctx.beginPath();
          ctx.arc(targetX, targetY, flashR, 0, Math.PI * 2);
          ctx.fill();
        }

        const expand = 1 - Math.pow(1 - burstT, 2.4);
        const fadeAlpha = burstT > 0.6 ? Math.max(0, 1 - (burstT - 0.6) / 0.4) : 1;
        const gravDrop = 0.5 * (gravity * 1.4) * burstT * burstT;
        const prevBurstT = Math.max(0, burstT - 0.018 * trailLen);
        const prevExpand = 1 - Math.pow(1 - prevBurstT, 2.4);
        const prevDrop = 0.5 * (gravity * 1.4) * prevBurstT * prevBurstT;

        for (let i = 0; i < sparkCount; i++) {
          const sparkSeed = b * 997 + cycleIdx * 131 + i * 5;
          const ang = (i / sparkCount) * Math.PI * 2 + (rand(seed, sparkSeed) - 0.5) * 0.25;
          const ringScale = 0.45 + 0.55 * rand(seed, sparkSeed + 1);
          const curR = expand * maxRadius * ringScale;
          const prevR = prevExpand * maxRadius * ringScale;

          const sx = targetX + Math.cos(ang) * curR;
          const sy = targetY + Math.sin(ang) * curR + gravDrop;
          const tx = targetX + Math.cos(ang) * prevR;
          const ty = targetY + Math.sin(ang) * prevR + prevDrop;

          const twinkleMul = twinkle > 0
            ? (1 - twinkle * (0.5 + 0.5 * Math.sin(t * (speed / 100) * 18 + i * 2.3 + b)))
            : 1;
          ctx.globalAlpha = baseAlpha * fadeAlpha * twinkleMul;

          ctx.strokeStyle = rocketColor;
          ctx.lineWidth = Math.max(1, size * 0.55);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          ctx.fillStyle = coreColor;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.8, size * 0.38), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }
  //=========This code for "Deterministic procedural Fireworks renderer with random color and multi-direction launch"=========
  function weatherRender(ctx,w,h,c,t,id){
    //=========This code for "Dispatch Fireworks weather preset"=========
    if(id==="fireworks"){renderFireworks(ctx,w,h,c,t,hash(id));return;}
    //=========This code for "Dispatch Fireworks weather preset"=========
    //=========This code for "Slow weather speed range"=========
    const seed=hash(id),count=Math.round(clamp(c.count,5,250,60)),size=clamp(c.size,1,40,4),speed=clamp(c.speed,5,300,100)/100,sway=clamp(c.sway,0,100,25)/100;
    //=========This code for "Slow weather speed range"=========
    const angle=clamp(c.angle,-180,180,15)*Math.PI/180;
    const rain=/rain|storm_slash|meteor/.test(id), rise=/embers|fireflies|bubbles|smoke|wisps/.test(id), float=/dust|mist|fog|spores|starfield|rune/.test(id);
    const defaults={rain:"#b9ddff",snow:"#f4fbff",fire:"#ff9f43",leaf:"#e99e57",magic:"#99d9ff",mist:"#aabaca"};
    let color=c.color || (rain?defaults.rain:/snow|blizzard|frost|feather/.test(id)?defaults.snow:/ember|fire/.test(id)?defaults.fire:/leaves|blossom/.test(id)?defaults.leaf:/mist|smoke|ash|dust/.test(id)?defaults.mist:defaults.magic);
    const secondary=c.secondary_color || "#fff4bc";
    const auto=rain?"streak":/snow|blizzard|frost/.test(id)?"flake":/leaves|blossom|feather/.test(id)?"leaf":/spark|meteor|fireflies|starfield/.test(id)?"star":/bubbles/.test(id)?"ring":/ember/.test(id)?"ember":"circle";
    const shape=c.shape && c.shape!=="auto"?c.shape:(id==="fireflies" && (c.core_ratio!=null || c.halo_alpha!=null)?"ember":auto);
    const spinRate=clamp(c.spin_rate,0,300,100)/100;
    const twinkle=clamp(c.twinkle,0,100,0)/100;
    const baseAlpha=ctx.globalAlpha;
    for(let i=0;i<count;i++){
      const a=rand(seed,i*4),b=rand(seed,i*4+1),v=.45+rand(seed,i*4+2),r=size*(.45+rand(seed,i*4+3));
      const travel=t*speed*(rain?115:float?18:42)*v*(rise?-1:1), dx=Math.sin(angle)*travel+Math.sin(t*speed+a*6)*sway*size*4;
      const x=mod(a*w+dx,w),y=mod(b*h+Math.cos(angle)*travel,h);
      const pulseFactor=twinkle>0?(1-twinkle*(0.5+0.5*Math.sin(t*speed*4+a*12))):1;
      ctx.globalAlpha=baseAlpha*(float?.35:.8)*(0.45+v*.35)*pulseFactor;
      if(c.shape==null || c.shape==="auto"){
        if(id==="matrix_glyphs" || id==="rune_motes"){
          const glyphs=String(c.glyph_chars || (id==="matrix_glyphs"?"01":"ᚠᚢᚱᚲ"));
          ctx.fillStyle=color;ctx.font=Math.max(8,r*3)+"px monospace";
          ctx.fillText(glyphs[Math.floor(rand(seed,i+53)*Math.max(1,glyphs.length))] || "0",x,y);continue;
        }
        if(id==="mist_fog" || id==="smoke_plume" || id==="shadow_wisps"){
          const spreadX=clamp(c.spread_x,1,10,5);
          ctx.save();ctx.fillStyle=color;ctx.globalAlpha*=.18;ctx.beginPath();ctx.ellipse(x,y,r*spreadX,r*2,Math.sin(t+a)*.3,0,Math.PI*2);ctx.fill();ctx.restore();continue;
        }
      }
      particle(ctx,x,y,r,shape,color,secondary,rain?-angle:Math.sin(t*spinRate+a*6)*.4*spinRate,t*spinRate,c);
    }
  }
  //=========This code for "Schema-driven particle rendering with Embers core ratio and family parameters"=========
  //=========This code for "Deterministic lighting trigger envelopes"=========
  function lightEnvelope(config,t,id){
    const mode=config.trigger_mode || "continuous";if(mode==="continuous")return 1;
    const duration=clamp(config.burst_sec,.02,60,mode==="random"?.45:.5);let elapsed;
    if(mode==="periodic"){const interval=clamp(config.interval_sec,.05,3600,3);elapsed=mod(t,interval);}
    else if(mode==="random"){const low=clamp(config.min_interval_sec,.05,3600,1.5),high=Math.max(low,clamp(config.max_interval_sec,.05,3600,5.5));const time=mod(t,3600);let start=0,index=0;while(index<72000){const next=start+low+(high-low)*rand(hash(id),index++);if(next>time)break;start=next;}elapsed=time-start;}
    else return 1;
    if(elapsed>=duration)return 0;
    const flash=(phase)=>phase<0?0:Math.exp(-phase*7/duration);
    return mode==="random"?Math.min(1,flash(elapsed)+.65*flash(elapsed-duration*.28)):flash(elapsed);
  }
  //=========This code for "Deterministic lighting trigger envelopes"=========
  function lightRender(ctx,w,h,c,t,id){
    //=========This code for "Slow light speed and trigger intensity"=========
    const intensity=Math.max(0,Number(c.intensity)||100)/100,speed=Math.max(0,Number(c.speed)||100)/100,x=w*clamp(c.pos_x,-50,150,50)/100,y=h*clamp(c.pos_y,-50,150,30)/100,r=Math.max(1,Math.max(w,h)*(Math.max(1,Number(c.radius)||80))/100),a=Number(c.angle||0)*Math.PI/180;
    const envelope=lightEnvelope(c,t,id);if(envelope<=0)return;
    //=========This code for "Slow light speed and trigger intensity"=========
    const color=c.color || (/frost|moon/.test(id)?"#bde9ff":/crimson|lava/.test(id)?"#ff523e":/emerald/.test(id)?"#62ffa9":/arcane|portal|plasma/.test(id)?"#ba7cff":"#ffe299"), secondary=c.secondary_color || "#ffffff";
    const pulse=.78+.22*Math.sin(t*speed*2+hash(id)%9), flicker=/candle|torch|campfire/.test(id)?(.8+.2*Math.sin(t*speed*3+Math.sin(t*speed*1.7))):pulse;
    ctx.globalAlpha*=Math.min(1,intensity*flicker)*envelope;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(.35,color);g.addColorStop(1,"transparent");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle=secondary;ctx.fillStyle=secondary;ctx.lineWidth=Math.max(1,w*.008);
//=========This code for "Distinct procedural lighting motifs with per-preset schema parameters"=========
    if(id==="lightning_sheet"){ctx.globalAlpha*=.65;ctx.fillRect(-x,-y,w,h);}
    else if(/lightning_strike|lightning_chain|electric_arc|plasma_core/.test(id)){
      const seed=hash(id)+Math.floor(t*speed*4);const branches=Math.round(clamp(c.branches,1,10,id==="lightning_chain"?5:3));
      ctx.lineWidth=Math.max(1,w*.008*clamp(c.bolt_width,.2,3,1));
      for(let b=0;b<branches;b++){ctx.beginPath();let px=(rand(seed,b)-.5)*w*.3,py=-h*.5;ctx.moveTo(px,py);for(let i=0;i<8;i++){px+=(rand(seed,b*13+i)-.5)*w*.14;py+=h*.12;ctx.lineTo(px,py);if(i===3){ctx.moveTo(px,py);ctx.lineTo(px+(rand(seed,b+40)-.5)*w*.2,py+h*.13);ctx.moveTo(px,py);}}ctx.stroke();}
    }else if(/torch_blaze|candle_flicker|campfire_glow/.test(id)){
      const tongues=Math.round(Math.max(1,Number(c.flame_tongues)||4));
      const maxScale=Math.max(0.05,(Number(c.flame_size_max)||100)/100);
      const minScale=Math.max(0.02,(Number(c.flame_size_min)||50)/100);
      const flameW=Math.max(0.05,(Number(c.flame_width)||100)/100);
      for(let i=0;i<tongues;i++){
        const frac=tongues>1?i/(tongues-1):1;
        const scale=minScale+(maxScale-minScale)*frac;
        const shift=(i-(tongues-1)/2)*w*.035*flameW;
        ctx.globalAlpha*=.9;
        ctx.beginPath();
        ctx.moveTo(shift,h*.08*scale);
        ctx.quadraticCurveTo(shift-w*.08*flameW*scale,-h*.03*scale,shift+Math.sin(t*speed*3+i)*w*.025*flameW*scale,-h*(.12+i*.025)*scale);
        ctx.quadraticCurveTo(shift+w*.08*flameW*scale,-h*.02*scale,shift,h*.08*scale);
        ctx.fill();
      }
    }else if(/sun_flare|sun_god_rays|moonlight_beam/.test(id)){
      const rayCount=Math.round(Math.max(1,Number(c.ray_count)||12));
      const rayReach=Math.max(0.05,(Number(c.ray_length)||80)/100);
      const rayLen=r*rayReach;
      for(let i=0;i<rayCount;i++){
        const angle=i*(Math.PI*2/rayCount)+t*speed*.04;
        ctx.save();
        ctx.rotate(angle);
        const grad=ctx.createLinearGradient(0,0,rayLen,0);
        grad.addColorStop(0,secondary);
        grad.addColorStop(0.35,secondary);
        grad.addColorStop(1,"transparent");
        ctx.fillStyle=grad;
        ctx.beginPath();
        ctx.moveTo(0,0);
        ctx.lineTo(rayLen,-r*.035*rayReach);
        ctx.lineTo(rayLen,r*.035*rayReach);
        ctx.closePath();
        ctx.globalAlpha*=.22;
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();ctx.arc(0,0,r*.15*rayReach,0,Math.PI*2);ctx.stroke();
    }else if(/spotlight_sweep|spotlight_top|laser_scan/.test(id)){
      const spread=clamp(c.beam_spread,.1,1,.4);
      ctx.rotate(id==="spotlight_sweep"?Math.sin(t*speed)*.5:0);ctx.beginPath();ctx.moveTo(0,-h*.25);ctx.lineTo(-r*spread,r*.8);ctx.lineTo(r*spread,r*.8);ctx.closePath();ctx.globalAlpha*=.3;ctx.fill();
    }else if(id==="aurora_borealis"){
      const ribbons=Math.round(clamp(c.ribbon_count,1,10,5)),waveH=clamp(c.wave_height,1,25,8)/100;
      for(let j=0;j<ribbons;j++){ctx.beginPath();for(let i=0;i<=40;i++){const px=(i/40-.5)*w*2,py=Math.sin(i*.25+t*speed+j)*h*waveH+j*h*.05;if(i===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.globalAlpha*=.8;ctx.lineWidth=Math.max(2,h*.025);ctx.stroke();}
    }
    //=========This code for "Distinct procedural lighting motifs with per-preset schema parameters"=========
    if(/lightning|electric/.test(id)){ctx.beginPath();ctx.moveTo(0,-h*.5);for(let i=0;i<7;i++)ctx.lineTo((rand(hash(id),i)-.5)*w*.2,i*h*.1-h*.4);ctx.stroke();}
    else if(/rays|beam|flare|lantern/.test(id) && !/spotlight/.test(id)){
      const spokeAlpha=clamp(c.spoke_alpha,0,1,0.5);
      if(spokeAlpha>0){
        const rayCount=Math.round(Math.max(1,Number(c.ray_count)||7));
        const rayReach=Math.max(0.05,(Number(c.ray_length)||80)/100);
        const rayLen=r*rayReach;
        for(let i=0;i<rayCount;i++){
          const ang=i*Math.PI*2/rayCount+t*speed*.1;
          const endX=Math.cos(ang)*rayLen, endY=Math.sin(ang)*rayLen;
          const lineGrad=ctx.createLinearGradient(0,0,endX,endY);
          lineGrad.addColorStop(0,secondary);
          lineGrad.addColorStop(0.35,secondary);
          lineGrad.addColorStop(1,"transparent");
          ctx.strokeStyle=lineGrad;
          ctx.globalAlpha*=spokeAlpha;
          ctx.beginPath();
          ctx.moveTo(0,0);
          ctx.lineTo(endX,endY);
          ctx.stroke();
        }
      }
    }
    else if(/halo|corona|portal|vortex/.test(id)){const ringScale=clamp(c.ring_scale,10,90,27)/100;ctx.beginPath();ctx.arc(0,0,r*ringScale,0,Math.PI*2);ctx.stroke();}
    else if(/scan|shimmer/.test(id)){const stripW=clamp(c.beam_spread,.05,.5,.1);ctx.fillRect(-r*(stripW/2),-h,r*stripW,h*2);}
    if(id==="shadow_vignette"){const clearR=clamp(c.inner_clear,0,80,15)/100;const shade=ctx.createRadialGradient(0,0,r*clearR,0,0,r);shade.addColorStop(0,"transparent");shade.addColorStop(1,c.inner_clear == null ? "#000000" : (c.color || "#000000"));ctx.fillStyle=shade;ctx.fillRect(-w,-h,w*2,h*2);}
    //=========This code for "Distinct procedural lighting motifs with per-preset schema parameters"=========
    ctx.restore();
  }
//=========This code for "Declarative per-preset schemas for Weather and Lighting effects"=========
  function buildWeatherSchema(id){
    const commonEnd=[R("opacity","Layer Opacity",1,0,1,.05),S("blend_mode","Blend Mode","source-over",["source-over","screen","lighter","overlay","color-dodge","soft-light"])];
    //=========This code for "Fireworks weather preset schema with launch direction and random color flag"=========
    if(id==="fireworks"){
      return [
        R("speed","Burst & Launch Speed",100,5,300),
        S("launch_direction","Launch Direction","bottom",[
          { value: "bottom", label: "From Bottom" },
          { value: "top", label: "From Top" },
          { value: "left", label: "From Left" },
          { value: "right", label: "From Right" },
          { value: "mixed", label: "Mixed (All Sides)" }
        ]),
        R("burst_count","Simultaneous Bursts",4,1,10,1),
        R("count","Sparks per Burst",48,12,150,1),
        R("size","Spark Size",3.5,1,20,0.5),
        R("trail_length","Trail Length",4,1,12,0.5),
        R("gravity","Gravity Droop",35,0,100,5),
        R("twinkle","Sparkle Twinkle (%)",60,0,100,5),
        { ...C("color","Burst Color","#ff4d6d"), randomToggleKey: "random_color" },
        { key: "random_color", type: "hidden_flag", default: false },
        C("secondary_color","Hot Core Color","#ffffff"),
        ...commonEnd
      ];
    }
    //=========This code for "Fireworks weather preset schema with launch direction and random color flag"=========
    if(/embers|fireflies/.test(id)){
      const isEmber=id==="embers_rising";
      return [R("speed","Rise Speed",100,5,300),R("count","Particle Count",60,5,250),R("size","Outer Size",isEmber?8:6,1,40),R("core_ratio","Inner Core Size (%)",40,10,95,1),R("halo_alpha","Outer Rim Opacity (%)",100,10,100,5),R("sway","Drift Sway",30,0,100),C("color","Outer Rim Color",isEmber?"#ff9f43":"#bef264"),C("secondary_color","Inner Core Color","#fff4bc"),...commonEnd];
    }
    if(/rain|storm_slash|meteor/.test(id)){
      return [R("speed","Fall Speed",120,5,300),R("count","Drop Count",70,5,250),R("size","Drop Width",3,1,20),R("streak_length","Streak Length",2.5,1,8,.5),R("angle","Slant Angle (°)",15,-180,180),C("color","Primary Color","#b9ddff"),C("secondary_color","Highlight Color","#ffffff"),...commonEnd];
    }
    if(/bubbles/.test(id)){
      return [R("speed","Rise Speed",80,5,300),R("count","Bubble Count",45,5,200),R("size","Bubble Radius",7,2,35),R("ring_width","Rim Thickness",0.3,0.1,1.0,0.05),R("sway","Wobble Sway",35,0,100),C("color","Bubble Color","#99d9ff"),C("secondary_color","Specular Highlight","#ffffff"),...commonEnd];
    }
    if(/mist_fog|smoke_plume|shadow_wisps/.test(id)){
      return [R("speed","Drift Speed",60,5,250),R("count","Cloud Count",40,5,180),R("size","Cloud Radius",12,3,40),R("spread_x","Horizontal Stretch",5,1,10,.5),R("sway","Turbulence Sway",30,0,100),C("color","Mist / Smoke Color","#aabaca"),...commonEnd];
    }
    if(/matrix_glyphs|rune_motes/.test(id)){
      return [R("speed","Stream Speed",90,5,300),R("count","Glyph Count",55,5,220),R("size","Glyph Size",6,2,24),{key:"glyph_chars",label:"Glyph Characters",type:"text",default:id==="matrix_glyphs"?"01":"ᚠᚢᚱᚲᛟᚹ"},R("angle","Drift Angle (°)",0,-180,180),C("color","Glyph Color",id==="matrix_glyphs"?"#34d399":"#99d9ff"),...commonEnd];
    }
    if(/starfield|arcane_sparks/.test(id)){
      return [R("speed","Drift Speed",75,5,300),R("count","Spark / Star Count",65,5,250),R("size","Particle Size",4,1,25),R("twinkle","Twinkle Intensity (%)",50,0,100,5),R("angle","Drift Angle (°)",15,-180,180),C("color","Primary Color","#99d9ff"),C("secondary_color","Core Color","#ffffff"),...commonEnd];
    }
    const isLeaf=/leaves|blossom|feather/.test(id);
    return [R("speed","Speed",95,5,300),R("count","Count",60,5,250),R("size","Particle Size",5,1,30),R("angle","Wind Angle (°)",15,-180,180),R("sway","Wind Sway",30,0,100),R("spin_rate","Tumble / Spin",100,0,300,10),S("shape","Particle Shape","auto",["auto","flake","leaf","circle","star"]),C("color","Primary Color",isLeaf?"#e99e57":"#f4fbff"),C("secondary_color","Secondary Color","#ffffff"),...commonEnd];
  }
  function buildLightSchema(id){
    const posFields=[R("pos_x","Center X (%)",50,0,100),R("pos_y","Center Y (%)",30,0,100),R("radius","Glow Radius (%)",80,10,200)];
    const commonEnd=[R("opacity","Layer Opacity",.85,0,1,.05),S("blend_mode","Blend Mode","screen",["screen","lighter","source-over","overlay","color-dodge","soft-light"])];
    const triggerFields=[S("trigger_mode","Trigger Mode","continuous",[{value:"continuous",label:"Continuous"},{value:"periodic",label:"Periodic Pulse"},{value:"random",label:"Randomized Strikes"}]),{key:"interval_sec",label:"Interval / Min (s)",type:"number",default:3,min:.05,step:.1},{key:"max_interval_sec",label:"Max Interval (s)",type:"number",default:5.5,min:.05,step:.1},{key:"burst_sec",label:"Burst Duration (s)",type:"number",default:.5,min:.02,step:.05}];
    if(id==="shadow_vignette"){
      return [R("intensity","Shadow Darkness",110,10,250),R("inner_clear","Clear Center (%)",15,0,80,1),...posFields,C("color","Vignette Color","#000000"),...commonEnd];
    }
    if(/lightning_strike|lightning_sheet|lightning_chain|electric_arc|plasma_core/.test(id)){
      return [R("intensity","Intensity",120,10,250),R("speed","Crackling Speed",110,5,300),...(id!=="lightning_sheet"?[R("branches","Bolt Branches",id==="lightning_chain"?5:3,1,10),R("bolt_width","Bolt Thickness",1,.2,3,.1)]:[]),...posFields,C("color","Aura Color","#ba7cff"),C("secondary_color","Bolt Core Color","#ffffff"),...triggerFields,...commonEnd];
    }
    if(/torch_blaze|candle_flicker|campfire_glow/.test(id)){
      return [R("intensity","Glow Intensity",110,10,250),R("speed","Flicker Rate",100,5,300),R("flame_tongues","Flame Tongues",4,1,8),R("flame_size_max","Max Flame Size (%)",100,20,250,5),R("flame_size_min","Min Flame Size (%)",50,10,150,5),R("flame_width","Flame Width (%)",100,20,250,5),...posFields,C("color","Flame Glow Color","#ff9f43"),C("secondary_color","Inner Flame Color","#fff4bc"),...commonEnd];
    }
    if(/sun_flare|sun_god_rays|moonlight_beam|spotlight_sweep|spotlight_top|lantern_sway|laser_scan/.test(id)){
      const isBeam=/spotlight|laser/.test(id);
      return [R("intensity","Beam Intensity",105,10,250),R("speed","Motion Speed",80,5,300),isBeam?R("beam_spread","Beam Width",.4,.1,1,.05):R("ray_count","Ray Count",12,3,24),R("angle","Beam Angle (°)",0,-180,180),...posFields,R("ray_length","Ray Length (%)",80,10,200,5),...(!isBeam?[R("spoke_alpha","Ray Spoke Opacity",.5,0,1,.05)]:[]),C("color","Beam Glow Color",/moon/.test(id)?"#bde9ff":"#ffe299"),C("secondary_color","Ray Core Color","#ffffff"),...commonEnd];
    }
    if(/halo|corona|portal|vortex/.test(id)){
      return [R("intensity","Radiance",110,10,250),R("speed","Pulse Speed",90,5,300),R("ring_scale","Inner Ring Size (%)",27,10,90,1),...posFields,C("color","Aura Color","#ba7cff"),C("secondary_color","Ring Color","#ffffff"),...commonEnd];
    }
    if(id==="aurora_borealis"){
      return [R("intensity","Glow Intensity",100,10,250),R("speed","Wave Speed",80,5,300),R("ribbon_count","Ribbon Count",5,1,10),R("wave_height","Wave Height (%)",8,1,25,1),R("pos_y","Vertical Pos (%)",30,0,100),R("radius","Spread Radius (%)",90,10,200),C("color","Primary Glow","#62ffa9"),C("secondary_color","Ribbon Color","#38bdf8"),...commonEnd];
    }
    return [R("intensity","Intensity",100,10,250),R("speed","Pulse Speed",100,5,300),R("angle","Angle (°)",0,-180,180),...posFields,C("color","Primary Color","#ffe299"),C("secondary_color","Secondary Color","#ffffff"),...triggerFields,...commonEnd];
  }
  function makeFxEntry(id,name,category,renderFn,schema){
    const descriptors=(schema || []).map(item=>({...item})),defaults={};
    descriptors.forEach(item=>{if(item.key && item.default!==undefined)defaults[item.key]=item.default;});
    return {id,label:name || label(id),category,schema:descriptors,defaults,render:renderFn};
  }
  weatherIds.forEach((id)=>weather.set(id,makeFxEntry(id,label(id),"Weather",(ctx,w,h,c,t)=>weatherRender(ctx,w,h,c,t,id),buildWeatherSchema(id))));
  lightIds.forEach((id)=>lights.set(id,makeFxEntry(id,label(id),"Lighting",(ctx,w,h,c,t)=>lightRender(ctx,w,h,c,t,id),buildLightSchema(id))));
  function registerCustomFX(kind,id,name,category,renderFn,schema=[],defaults={}){const registry=kind==="weather"?weather:kind==="light"?lights:null;if(!registry || typeof id!=="string" || !id || typeof renderFn!=="function")throw new Error("Provide a weather/light kind, ID, and render function.");const entry=makeFxEntry(id,name || id,category || "Custom",renderFn,schema);entry.defaults={...entry.defaults,...defaults};registry.set(id,entry);}
  function getFxDefinition(kind,id){const registry=kind==="weather"?weather:kind==="light"?lights:null;const def=registry?.get(id);return def?{...def,schema:def.schema.map(item=>({...item})),defaults:{...def.defaults}}:null;}
  //=========This code for "Declarative per-preset schemas for Weather and Lighting effects"=========
  function render(ctx,w,h,config,t){const registry=config.type==="weather"?weather:config.type==="light"?lights:null,fx=registry?.get(config.preset);if(!fx)return;ctx.save();ctx.globalCompositeOperation=config.blend_mode || "source-over";try{fx.render(ctx,w,h,config,t);}finally{ctx.restore();}}
  //=========This code for "Skip hidden effect layers"=========
  function renderStaticLayer(ctx,w,h,config){if(config?.visible===false)return;ctx.save();ctx.globalAlpha*=clamp(config.opacity,0,1,config.type==="light"?.85:1);render(ctx,w,h,config,.35);ctx.restore();}
  function mountLiveCanvas(container,w,h,config,styles){const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;";if(styles)Object.assign(canvas.style,styles);container.appendChild(canvas);const ctx=canvas.getContext("2d");let start=null,last=null,time=0,frame=0,stopped=false;const alpha=clamp(config.opacity,0,1,config.type==="light"?.85:1);canvas.style.opacity=alpha;canvas.style.mixBlendMode=config.blend_mode==="lighter"?"plus-lighter":(config.blend_mode || "normal");function tick(now){if(stopped || !canvas.isConnected || canvas.closest(".dga_hidden"))return;if(config?.visible===false){ctx.clearRect(0,0,w,h);frame=requestAnimationFrame(tick);return;}if(start===null){start=now;last=now;}time+=Math.min(.1,(now-last)/1000);last=now;ctx.clearRect(0,0,w,h);render(ctx,w,h,{...config,opacity:1,blend_mode:"source-over"},time);frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);canvas.dgaStopFX=()=>{stopped=true;cancelAnimationFrame(frame);};return canvas;}
  //=========This code for "Render a time-specific effect frame"=========
  function renderFrame(ctx,w,h,config,time){if(config?.visible===false)return;ctx.save();ctx.globalAlpha*=clamp(config.opacity,0,1,config.type==="light"?.85:1);render(ctx,w,h,config,time);ctx.restore();}
  //=========This code for "Skip hidden effect layers"=========
  //=========This code for "Render a time-specific effect frame"=========
  //=========This code for "Expose procedural base pattern registry"=========
  return {registerCustomFX,getWeatherPresets:()=>Array.from(weather.values(),({id,label,category})=>({id,label,category})),getLightPresets:()=>Array.from(lights.values(),({id,label,category})=>({id,label,category})),getWeatherDefinition:(id)=>getFxDefinition("weather",id),getLightDefinition:(id)=>getFxDefinition("light",id),getFxDefinition,renderStaticLayer,renderFrame,mountLiveCanvas,registerCustomPattern,getPatternPresets,getPatternDefinition,renderPattern};
  //=========This code for "Expose procedural base pattern registry"=========
})();
//=========This code for "Procedural weather and lighting effects"=========
