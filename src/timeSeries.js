// Dates, captions and measurements for the fixed-camera comparisons. Each
// chapter opens the actual simulation at 11 am on the date of its photograph.
const dates=[.125,18.125,52.125,144.125]
function series(id,place,title,text,metrics,rows){
  const below=place==='depths',category=below?'Adventures':'Townsfolk'
  const chapters=rows.map(([title,text,...counts],i)=>{
    const time=dates[i],art=id+'-'+i
    return {id:'page-'+art,art,seed:'1234',town:'Mossmere',code:'v4~'+time,time,
      title,text,category,pace:.32,seconds:10,counts,...(below?{view:place}:{room:place})}
  })
  return {id,title,art:chapters[3].art,text,category,compare:true,place,metrics,chapters}
}
export const seriesBooks=[
  series('tavern','inn','The Gilded Hare',
    'Two tables, a handful of casks and a fire. Watch bread sales pay for the tavern’s first gallery, a pipe organ and a whole new wing.',
    [['Wheat','loaves'],['House','level']],[
      ['Before the first sale','The fire is lit. The innkeeper has yet to sell the first loaf.',0,1],
      ['A seat by the stair','A staircase leads to a snug above the casks. Downstairs, the hearth still draws the biggest crowd.',69,1],
      ['The organ loft','A narrow room opens off the bar. Its tallest pipes reach almost to the rafters.',193,1],
      ['A table for the guild','A great chandelier now hangs above the bar. The company can take supper beside the organ.',594,4]
    ]),
  series('hearth','home1','The Long Hearth',
    'A family makes room for guests, rings the supper table with portraits and brings its orchard indoors. Follow the household over three years.',
    [['Beer','suppers'],['UsersRound','guests']],[
      ['Moving in','There are plain boards underfoot and a single bed by the window.',0,0],
      ['Company for supper','The family has woven a rug for the dining table and found a corner for books.',4,3],
      ['The faces on the wall','An annex holds portraits of the household. The bed has gained a carved canopy.',8,5],
      ['A garden behind glass','The path past the portraits leads into a winter garden. A tree from the orchard grows inside.',18,9]
    ]),
  series('crossings','depths','Beneath the valley',
    'Follow the first expeditions into the chasm. Camps become outposts, sluices reopen and a sealed treasury rises from the rock.',
    [['Gem','relics'],['Hammer','repairs']],[
      ['The first descent','The ferry is tied to the quay. Beyond the stair, unlit crossings lead into the rock.',0,0],
      ['A light at each fork','Explorers have brought two relics home. The first repaired crossings guide the companies back to the stair.',2,6],
      ['The hidden channels','Water returns to the old channels. The guild has recovered five relics, but two halls still await the surveyors.',5,7],
      ['The workings restored','All seven relics have come to light. Look for the enamel dome, the guild banners and the waterwheel.',7,7]
    ])
]
