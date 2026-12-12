const ink="#0b1025"
importScripts("hull.js?v=02")
onmessage=({data:{map,rooms,coords}})=>{
 const {can}=paintDeck(map,rooms,coords,new OffscreenCanvas(2400,1800))
 const image=can.transferToImageBitmap()
 postMessage({map,can:image},[image])
}
