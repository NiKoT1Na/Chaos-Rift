function makeMika(T){
 const root=new T.Group(),skin=0xffc2a0,hair=0x14204a,ink=0x0b1133,blue=0x27366a,red=0xf72148,ice=0x1fe4fd,white=0xf6faff,gold=0xffd728,pi=Math.PI;
 const mats={},round=new T.SphereGeometry(1,24,16);
 function attach(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
 function joint(p,...xyz){return attach(p,new T.Group(),...xyz)}
 function mesh(p,g,m,...xyz){return attach(p,new T.Mesh(g,mats[m]??=new T.MeshToonMaterial({color:m,side:T.DoubleSide})),...xyz)}
 function oval(p,m,x,y,z,a,b,c){let o=mesh(p,round,m,x,y,z);o.scale.set(a,b,c);return o}
 function tube(p,m,x,y,z,r,s,h){return mesh(p,new T.CylinderGeometry(r,s,h,20),m,x,y,z)}
 function ribbon(p,m,pts,r,end=.01){
  const path=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),g=new T.TubeGeometry(path,12,1,8,false),a=g.attributes.position;
  for(let i=0;i<a.count;i++){const u=Math.floor(i/9)/12,mid=path.getPointAt(u),v=new T.Vector3().fromBufferAttribute(a,i).sub(mid).multiplyScalar(r*(1-u)+end*u).add(mid);a.setXYZ(i,v.x,v.y,v.z)}
  return mesh(p,g,m,0,0,0)
 }
 const body=joint(root,0,1.02,0),torso=joint(body,0,0,0);
 tube(torso,blue,0,.24,0,.203,.161,.46).scale.z=.72;
 oval(torso,blue,0,.435,0,.247,.099,.146);
 tube(torso,skin,0,.545,0,.08,.085,.17);
 tube(torso,ink,0,.037,0,.174,.186,.08).scale.z=.8;
 const head=joint(torso,0,.762,0);
 oval(head,skin,0,0,.016,.249,.265,.24);
 oval(head,hair,0,.046,-.061,.28,.286,.25);
 const limbs=[];
 for(let k of [-1,1]){
  const eye=joint(head,k*.098,-.016,.234);eye.rotation.y=k*.35;
  oval(eye,white,0,0,0,.066,.069,.016);
  oval(eye,ink,0,.004,.01,.046,.064,.012);
  oval(eye,0x008cbe,0,-.006,.016,.039,.05,.012);
  oval(eye,ink,0,.006,.023,.026,.04,.009);
  oval(eye,white,-.013,.03,.032,.014,.016,.004);
  oval(eye,ice,.01,-.036,.027,.016,.009,.003);
  ribbon(eye,ink,[[k*.082,.068,0],[k*.032,.061,.019],[-k*.041,.048,.013],[-k*.066,.021,0]],.012,.005);
  oval(eye,hair,0,.097,-.009,.06,.009,.007).rotation.z=k*.24;
  oval(eye,0xff937e,k*.032,-.084,-.019,.04,.009,.005);
  oval(head,skin,k*.24,-.04,0,.036,.061,.04);
  oval(head,gold,k*.25,-.09,.022,.014,.025,.016);
  for(let j=0;j<4;j++)ribbon(head,j%2?hair:0x1e2a59,[[0,.27,-.05],[k*.186,.211,.04-j*.04],[k*.247,.04,.095-j*.05],[k*(.23+j*.025),-.22-j*.022,.14-j*.1]],.109);
  ribbon(head,ice,[[k*.254,.074,.078],[k*.263,-.11,.09],[k*.234,-.236,.13]],.013,.001);
  ribbon(torso,white,[[k*.175,.48,.08],[k*.11,.411,.14],[0,.337,.15]],.027);
  let shoulder=joint(torso,k*.212,.435,0),elbow=joint(shoulder,0,-.27,0);
  oval(shoulder,blue,0,-.112,0,.094,.194,.092);
  tube(elbow,blue,0,-.107,0,.079,.069,.264);
  oval(elbow,blue,0,0,0,.08,.08,.08);
  for(let y of [-.175,-.211])tube(elbow,white,0,y,0,.073,.073,.016);
  oval(elbow,ink,0,-.294,0,.061,.089,.063);
  oval(elbow,skin,0,-.332,.022,.056,.056,.051);
  const thigh=joint(body,k*.1,0,0),shin=joint(thigh,0,-.45,0);
  tube(thigh,skin,0,-.248,0,.093,.066,.408);
  tube(thigh,ink,0,-.148,0,.113,.094,.322);
  tube(thigh,ice,0,-.298,0,.095,.095,.012);
  oval(shin,skin,0,0,0,.067,.068,.067);
  tube(shin,skin,0,-.201,0,.066,.045,.404);
  oval(shin,skin,0,-.115,-.007,.068,.144,.069);
  tube(shin,white,0,-.363,0,.061,.058,.125);
  tube(shin,blue,0,-.318,0,.062,.062,.014);
  oval(shin,white,0,-.449,.038,.085,.089,.154);
  oval(shin,ink,0,-.502,.039,.092,.048,.163);
  oval(shin,ice,0,-.514,.039,.093,.033,.165);
  oval(shin,blue,0,-.437,-.068,.072,.055,.047);
  limbs.push({k,shoulder,elbow,thigh,shin})
 }
 for(let i=-3;i<=3;i++){
  let x=i*.062;
  ribbon(head,i%2?hair:0x202c57,[[0,.266,-.015],[x*.57,.25,.12],[x,.175,.216-Math.abs(x)*.32],[x-.046,.038+Math.abs(i%3)*.03,.27-Math.abs(x)*.37]],.081,.003)
 }
 for(let j=0;j<2;j++)oval(head,gold,.197,.119+j*.042,.176,.059,.012,.018).rotation.z=.6;
 ribbon(head,0xa03d51,[[-.042,-.126,.22],[0,-.136,.219],[.042,-.122,.22]],.005,.005);
 const pony=joint(head,0,.195,-.202);
 oval(pony,gold,0,0,0,.092,.097,.09);
 for(let i=-2;i<=2;i++)ribbon(pony,i%2?0x1f3682:hair,[[0,0,-.012],[i*.039,.021,-.186],[i*.052,-.242,-.302],[i*.053-.07,-.452,-.404],[i*.082-.16,-.499,-.527]],.086,.003);
 ribbon(pony,ice,[[.079,-.071,-.278],[.098,-.274,-.373],[.04,-.448,-.456],[-.08,-.506,-.528]],.032,.006);
 oval(torso,red,0,.514,0,.19,.066,.172);
 oval(torso,red,0,.359,.163,.052,.088,.031);
 const scarf=joint(torso,-.132,.492,-.082);
 ribbon(scarf,red,[[0,0,0],[-.156,-.04,-.19],[-.26,.076,-.416],[-.434,.002,-.635],[-.52,.092,-.812]],.081,.027).scale.y=.58;
 const folds=[],g=new T.BufferGeometry(),verts=[],faces=[];
 for(let row=0;row<5;row++)for(let j=0;j<=64;j++){
  const a=j*Math.PI/32,f=[0,.76,.8,.89,1][row],r=.181+f*(.159+.025*Math.cos(16*a)),idx=verts.length/3;
  verts.push(r*Math.sin(a),.034-.362*f,r*.81*Math.cos(a));
  if(row&&j)faces.push(idx-66,idx-65,idx,idx-66,idx,idx-1);
  folds.push({a,f,r})
 }
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(faces);
 const skirt=mesh(body,g,blue,0,0,0);
 skirt.material=[blue,white].map(color=>new T.MeshToonMaterial({color,side:T.DoubleSide}));
 for(let i=0;i<4;i++)g.addGroup(i*384,384,i===2?1:0);
 root.pose=(time,cycle,run,air,vy,turn)=>{
  const stride=Math.sin(cycle),bounce=Math.abs(Math.sin(cycle))*.045*run;
  body.position.y=1.02+bounce+Math.sin(time*3)*.008;
  torso.rotation.x=.025+run*.255;torso.rotation.z=-turn*.12;
  head.rotation.x=-run*.15;head.rotation.y=.06*Math.sin(time*2);
  pony.rotation.x=.15*Math.sin(time*6)+run*.6;pony.rotation.y=.21*Math.sin(time*5);
  scarf.rotation.y=.25*Math.sin(time*7);scarf.rotation.x=.25*Math.sin(time*8)-.12;
  for(let {k,shoulder,elbow,thigh,shin} of limbs){
   const phase=k*stride;
   shoulder.rotation.z=k*(air?1.09:.18);shoulder.rotation.x=air?k*.41:phase*run-.11;
   elbow.rotation.x=-.18-.99*run;
   thigh.rotation.x=air?(k>0?-1.08:.27):(-phase*.77-.18)*run;
   shin.rotation.x=air?1.04:Math.max(0,k*Math.cos(cycle))*1.21*run+.04
  }
  const pos=g.attributes.position;
  folds.forEach(({a,f,r},i)=>{
   const lift=(air?.061:.012*run)+.014*Math.sin(a*3+time*7)+.012*stride*run*Math.sin(a);
   const reach=(Math.abs(stride)*run*.119+(air?.138:0))*f*f;
   pos.setXYZ(i,(r+f*lift*.5)*Math.sin(a),.034-.362*f+lift*f*f,(r*.81+reach)*Math.cos(a)-run*.037*f);
  });pos.needsUpdate=true;g.computeVertexNormals()
 };
 return root;
}
