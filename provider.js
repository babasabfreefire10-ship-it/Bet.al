/*
 * Sports-data adapter only. Configure a licensed/contracted feed provider
 * after receiving credentials and checking its permitted use.
 * This demo deliberately returns fictional fixtures and no real odds.
 */
async function getEvents() {
  if (process.env.SPORTS_DATA_PROVIDER !== "demo") {
    throw new Error("Provider adapter not configured. Add the contracted provider integration.");
  }
  return [
    {id:"demo-101",sport:"Futboll",competition:"Demo League",home:"Tirana Demo",away:"Shkodra Demo",startsAt:new Date(Date.now()+3600000).toISOString(),status:"scheduled",markets:[]},
    {id:"demo-102",sport:"Basketboll",competition:"Demo Cup",home:"Eagles Demo",away:"Wolves Demo",startsAt:new Date(Date.now()+7200000).toISOString(),status:"scheduled",markets:[]},
    {id:"demo-103",sport:"Tenis",competition:"Demo Open",home:"Player A",away:"Player B",startsAt:new Date(Date.now()+10800000).toISOString(),status:"scheduled",markets:[]}
  ];
}
module.exports = {getEvents};
