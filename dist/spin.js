importScripts("land.js","planet.js");
onmessage = ({data:{side,view,draft}}) => {
  const pixels=Planet.render(side,view,draft);
  postMessage({side,view,pixels},[pixels.buffer]);
};
