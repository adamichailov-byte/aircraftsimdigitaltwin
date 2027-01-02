import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Static, single-owner parts can share one draw with vertex colours.
// Animated and textured surfaces retain their own material.
export function combine(group,meshes){
 if(meshes.length<2)return
 const parts=meshes.map(m=>{
   const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   m.updateMatrix()
   geo.applyMatrix4(m.matrix)
   const colors=new Float32Array(geo.attributes.position.count*3)
   const shading=geo.attributes.color?.array
   for(let i=0;i<colors.length;i+=3){
     m.material.color.toArray(colors,i)
     if(shading)for(let k=i;k<i+3;k++)colors[k]*=shading[k]
   }
   geo.setAttribute('color',new T.BufferAttribute(colors,3))
   return geo
 })
 const mat=meshes[0].material.clone()
 mat.color.set(0xffffff)
 mat.vertexColors=true
 mat.userData.initial=0xffffff
 const batched=new T.Mesh(mergeGeometries(parts),mat)
 batched.userData={...meshes[0].userData,base:mat.color.clone()}
 if(meshes.some(mesh=>mesh.userData.sourceSlots)){
   batched.userData.sourceSlots=meshes.flatMap(mesh=>mesh.userData.sourceSlots||[])
 }
 group.remove(...meshes)
 group.add(batched)
 return batched
}
