// Everything Summer can do and say without any help from Claude.
// TRICKS: name -> button label (null = no button) and what she thinks while doing it.
const TRICKS = {
  paw:    {label:'Paw',       say:['Here is my paw. Where is my biscuit?','Shake! Now you owe me.','High five, Mum!']},
  spin:   {label:'Spin',      say:['Something is following me. It is my bum.','Wheeeee!','Did I catch it? The tail?']},
  roll:   {label:'Roll over', say:['Belly is open for business.','Everything is upside down and I love it.','Ooh. Yep. Left a bit.']},
  speak:  {label:'Speak',     say:['WOOF. Also, woo-woo-woo.','I have a LOT to say about this.','BORK. That was for the postie.']},
  kiss:   {label:'Kisses',    say:['Hold still. You have a face.','Mwah mwah mwah mwah.','Kisses! With extra slobber!']},
  zoom:   {label:'Zoomies',   say:['I HAVE THE ZOOMIES!','CANNOT STOP. WILL NOT STOP.','Nyoooooom!']},
  down:   {label:'Lie down',  say:['Fine. But I will sigh about it.','So tired. I did nothing all day.','Floor time.']},
  shake:  {label:'Shake',     say:['Ah-CHOO! Sorry about your shirt.','Flubba lubba lubba.','My face takes a while to stop.']},
  cuddle: {label:'Cuddle',    say:['Scooch over. The couch is mine.','I am a lap dog. All thirty kilos.','Best spot in the house.']},
  catch:  {label:'Treat',     say:['Got it! What was it?','Crunch crunch. Another?','I am starving. I have never eaten before.']},
  tilt:   {label:null,        say:['Hmm?','Go on…','I am listening with both ears.']}
};

// What she hears -> what she does. First match wins.
const HEARS = [
  [/\b(good\s?night|bed\s?time|sleep|tired|nap)\b/, 'down', ['Night night, Mum. I get the middle of the bed.','Already asleep. This is me talking in my sleep.']],
  [/\b(sad|cry|crying|upset|bad day|rough day|lonely|miss you|missed you|stressed|hug)\b/, 'cuddle', ['Come here. I will sit on you until it is better.','I missed you too. You were gone nine hundred years.','I have big jowls and they are good for leaning on.']],
  [/\b(high ?five|paw|shake hands|shake my hand|shake)\b/, 'paw', null],
  [/\b(roll|belly|tummy|play dead)\b/, 'roll', null],
  [/\b(spin|twirl|turn around|circle|tail)\b/, 'spin', null],
  [/\b(kiss|kisses|love you|lick|smooch|give us a kiss)\b/, 'kiss', ['I love you more. Hold still.','Love you! Here is my entire tongue.']],
  [/\b(speak|bark|sing|talk to me|woof|say something)\b/, 'speak', null],
  [/\b(lie down|lay down|drop|down|stay)\b/, 'down', null],
  [/\b(sit)\b/, 'tilt', ['I am ALREADY sitting. Pay the dog.','Sitting. Nailed it.']],
  [/\b(walk|walkies|park|beach|car|ride|lead|leash|outside)\b/, 'zoom', ['Did you say WALK?!','YES. YES. YES. YES. Going NOW.','Shotgun! I call the front seat!']],
  [/\b(ball|run|zoom|zoomies|chase|play|fetch|game)\b/, 'zoom', ['Play? PLAY! I was born for this!','You cannot catch me!']],
  [/\b(cuddle|snuggle|couch|lap|come here|come)\b/, 'cuddle', null],
  [/\b(treat|biscuit|dinner|breakfast|lunch|food|hungry|eat|chicken|cheese|bacon|sausage|bone|snack)\b/, 'catch', ['Did you say FOOD?','Yes please. And yours as well.','I have not eaten in four whole minutes.']],
  [/\b(who'?s a good girl|good girl|good dog|clever|smart|beautiful|pretty|gorgeous|best dog)\b/, 'spin', ['Is it me? IT IS ME!','I KNEW it. I am the good girl!','Say it again. Slower.']],
  [/\b(bath|wash|vet|nail|nails)\b/, 'down', ['No thank you. I do not live here any more.','Pretend I am not here.','I am suddenly very sick. Oh wait. Not VET sick.']],
  [/\b(cat|possum|bird|kangaroo|roo|postie|postman|magpie|lizard|snake)\b/, 'speak', ['WHERE? I will tell it off!','I will bark at it from a safe distance.']],
  [/\b(fart|smell|stink|stinky|pooh?|gross)\b/, 'tilt', ['That was the couch.','I have no idea what you mean. Open a window.']],
  [/\b(naughty|bad girl|bad dog|did you do this|what did you do|who did)\b/, 'down', ['It was like that when I got here.','I have never seen that shoe in my life.']],
  [/\b(hello|hi|hey|morning|afternoon|g'?day|home)\b/, 'zoom', ['MUM! It is you! It is really you!','You are HOME! I told everyone you would come back!']],
  [/\b(sneeze|bless you|nose|boop|jowls|drool|slobber)\b/, 'shake', null],
  [/\bhow are you|how'?s it going|you ok\b/, 'speak', ['Excellent. Hungry. Excellent.','I licked a window today, so pretty good.']],
  [/\bwhat (are|have) you\b|\bwhat did you\b/, 'tilt', ['I guarded the couch. Nobody took it.','I barked at a leaf. It left.']],
  [/\bjoke|funny|laugh\b/, 'shake', ['Knock knock. Who is there? WHO IS THERE? WOOF WOOF WOOF.','What do you call a boxer with a biscuit? Finished.']],
  [/\bhow old\b/, 'tilt', ['I am a puppy. I have always been a puppy.']],
  [/\bsorry\b/, 'kiss', ['I forgave you before you did it.']],
  [/\b(bye|see you|going out|going to work)\b/, 'tilt', ['Going? Without ME?','I will sit at the door and be dramatic.']],
  [/\bsummer\b/, 'tilt', ['That is my name! What did I win?','Yes? Summer speaking.']]
];

const PUZZLED = ['Is that a kind of biscuit?','I understood none of that, but I love your voice.','Big words. Small dog brain.','Mm-hm. Mm-hm. And then dinner?','Tell me more. Scratch my ear while you do.','I agree completely. With what, I do not know.'];
const IDLE_THOUGHTS = [['tilt','Did the fridge just open?'],['tilt','What was that? Was it a leaf?'],['shake','Ah-CHOO!'],['speak','Just checking the bark still works.'],['spin','Hang on. There is a tail back here.'],['down','I will just rest my eyes.'],['paw','Hello? Pat this?'],[null,'I am not staring. You are staring.'],[null,'You smell like toast. I respect that.'],[null,'My tongue does not fit in my face.']];
const PATS = ['Oh yes. Right there.','Do not stop. Ever.','Leg is going to start kicking.','You are very good at this.','Behind the ear. BEHIND the ear.'];
