/* ICT & Coding Corner and Career Guidance: sub-navigation, projects with steps, syllabus map, tools, quick reference,
   pathways table, streams, careers and exams, planning. Styles: styles/guides.css.
   Facts: Kerala SCERT/KITE ICT textbooks (2025 edition), HSCAP, polyadmission.org, entrance-exam bodies. Always verify dates and rules on the official site. */
function gdLink(u,t){return '<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+t+'</a>'}
function gdTabs(barId,after){
  var bar=document.getElementById(barId);if(!bar||bar.dataset.on)return;bar.dataset.on='1';
  function pick(btn,focus){
    Array.prototype.forEach.call(bar.querySelectorAll('[role=tab]'),function(b){var on=b===btn;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;var p=document.getElementById(b.dataset.p);if(p){p.hidden=!on;if(on){p.classList.remove('sp-in');void p.offsetWidth;p.classList.add('sp-in')}}});
    if(focus)btn.focus();if(after)after(btn.dataset.p);
    var r=bar.getBoundingClientRect();if(r.top<80)window.scrollTo({top:window.scrollY+r.top-100,behavior:'smooth'});
  }
  bar.addEventListener('click',function(e){var b=e.target.closest('[role=tab]');if(b)pick(b,false)});
  bar.addEventListener('keydown',function(e){
    var t=Array.prototype.slice.call(bar.querySelectorAll('[role=tab]')),i=t.indexOf(document.activeElement),k=-1;
    if(i<0)return;if(e.key==='ArrowRight')k=(i+1)%t.length;else if(e.key==='ArrowLeft')k=(i+t.length-1)%t.length;else if(e.key==='Home')k=0;else if(e.key==='End')k=t.length-1;
    if(k>=0){e.preventDefault();pick(t[k],true)}
  });
  bar._pick=function(pid){var b=bar.querySelector('[data-p="'+pid+'"]');if(b)pick(b,false)};
}

/* ======================= ICT & Coding Corner ======================= */
var ICT_CATS=[['all','All'],['block','Block coding'],['py','Python'],['web','Web pages'],['design','Design & media'],['robot','Robotics & IoT'],['ai','AI & ML']];
var ICT_LVLS=[['all','Any level'],['Beginner','Beginner'],['Intermediate','Intermediate'],['Advanced','Advanced']];
var ICT_PROJ=[
 ['block-1','block','Beginner','Interactive Maze Game','PictoBlox or Scratch','45-60 min','Create a sprite maze where the player moves with arrow keys, avoids obstacles and collects points.','Events, motion, conditions and variables.',['Draw or import a maze backdrop and a player sprite.','Use "when key pressed" blocks to move with the arrow keys.','Add "if touching colour (wall) then go back" so the walls block the player.','Add a collectible sprite and a Score variable that rises when you touch it.','Add a goal sprite that says "You win" and stops the game.']],
 ['block-2','block','Beginner','Quiz Game with a Score','PictoBlox or Scratch','45 min','Ask five questions, check each answer and show the final score.','Ask-and-wait blocks, if/else, variables and lists.',['Make a variable called Score and set it to 0.','Use "ask ... and wait" and compare the answer with the correct one.','If it is right, change Score by 1 and say "Correct"; otherwise say the right answer.','Repeat for five questions (a list of questions keeps the code shorter).','End by showing the Score out of 5.']],
 ['block-3','block','Intermediate','Catch the Falling Objects','PictoBlox or Scratch','60-90 min','A basket catches falling items. Missing three ends the game.','Loops, random numbers, variables and game rules.',['Make the basket follow the mouse left and right.','Give the falling sprite a random x position at the top, then change y by -5 in a forever loop.','If it touches the basket, add 1 to Score and send it back to the top.','If it reaches the bottom, reduce Lives by 1.','When Lives reaches 0, stop everything and show the Score.','Make the objects fall faster as the Score grows.']],
 ['py-1','py','Beginner','Number Guessing Game','Python','30-45 min','The computer picks a number from 1 to 100 and gives hints until you find it.','The random module, while loops, input and if/elif/else.',['Pick secret = random.randint(1, 100).','Loop: guess = int(input("Guess: ")).','Print "too high", "too low" or "correct" by comparing guess with secret.','Count the attempts and print them at the end.','Limit the game to 7 tries.']],
 ['py-2','py','Beginner','Times-table Quiz','Python','30 min','Ask ten random multiplication questions and report the score.','For loops, random numbers, int() and f-strings.',['Start with score = 0.','Repeat 10 times: pick a and b between 2 and 12.','Ask int(input(f"{a} x {b} = ")).','If it is right add 1 to score, otherwise show the correct answer.','Print the score with a message that depends on how many were right.']],
 ['py-3','py','Intermediate','Marks and Grade Calculator','Python','45 min','Enter marks for several subjects and get the total, percentage and grade.','Lists, loops, arithmetic and if/elif.',['Ask how many subjects there are.','Loop that many times, read each mark and append it to a list.','Use sum(marks) for the total (assume each subject is out of 100).','Work out the percentage and choose a grade with if/elif ranges.','Print a neat summary with f-strings.']],
 ['py-4','py','Intermediate','To-do List in the Terminal','Python','60-90 min','Add, view and remove tasks from a simple menu.','Lists, functions, a menu loop and input checking.',['Create an empty list called tasks.','Write add_task(), show_tasks() and remove_task() as functions.','Build a while loop that shows a menu and reads the choice.','Handle wrong input, such as a task number that does not exist.','Extension: save the tasks to a text file and load them next time.']],
 ['py-5','py','Intermediate','Password Strength Checker','Python','45 min','Score a password on length, digits, capital letters and symbols.','Strings, looping over characters and str methods such as isdigit() and isupper().',['Read the password with input() (never test a real password you use).','Check that len(password) is at least 8.','Loop over the characters and note whether there is a digit, a capital, a small letter and a symbol.','Add a point for each rule that passes.','Print Weak, Medium or Strong and a tip for improving it.']],
 ['py-6','py','Beginner','Turtle Patterns','Python (turtle module)','30 min','Draw squares, stars and spirals with Python\'s turtle module.','Importing a module, for loops, angles and functions.',['import turtle, then t = turtle.Turtle().','Draw a square: repeat 4 times forward(100) and right(90).','Change the turning angle to 144 degrees to draw a five-pointed star.','Change the colour inside the loop to make a rainbow.','Draw a spiral by making forward() a little longer each step.']],
 ['web-1','web','Beginner','About Me Web Page','HTML in any text editor','45 min','Build a one-page site about yourself with headings, a picture, a list and links.','The HTML skeleton, headings, paragraphs, lists, images and links.',['Create index.html with doctype, html, head (with a title) and body.','Add an h1 with your name and a p with a short introduction.','Add a ul listing your hobbies.','Insert an img with a meaningful alt text.','Add a link to a favourite site and open the file in a browser.']],
 ['web-2','web','Intermediate','School Event Poster Page','HTML and CSS','60-90 min','Style a one-page poster for a school event using CSS.','CSS selectors, colours, fonts, the box model and flexbox.',['Write the HTML: a header, a details section and a footer.','Link a style.css file in the head.','Set fonts and colours with class selectors.','Use padding, margin and border to space the blocks.','Centre the content with display: flex.','Add a media query for phones (max-width: 600px).']],
 ['web-3','web','Intermediate','Photo Gallery with CSS Grid','HTML and CSS','60 min','Lay out a responsive photo gallery that adapts to phone and desktop.','CSS grid, gap, image sizing and hover effects.',['Put 6 to 9 images inside a div with class "gallery".','Use display: grid with grid-template-columns: repeat(3, 1fr) and a gap.','Set img width to 100% with object-fit: cover.','Add a hover effect with transform or opacity and a transition.','Switch to repeat(auto-fit, minmax(150px, 1fr)) so it adapts to any screen.']],
 ['design-1','design','Beginner','School Club Logo','Inkscape','45 min','Design a simple logo for a school club using shapes and text.','Vector shapes, fill and stroke, alignment, text and export.',['Set a square page.','Draw base shapes such as a circle and a star.','Combine shapes with Path > Union or Difference.','Add the club name and convert the text to a path.','Choose two or three colours and align everything.','Export a PNG and keep the SVG file.']],
 ['design-2','design','Intermediate','Event Poster or Newsletter Page','Desktop publishing software such as Scribus','60-90 min','Lay out a poster or newsletter page with columns, images and text styles.','Page setup, frames, paragraph styles, images and PDF export.',['Create an A4 document with margins.','Add a text frame for the title and give it a paragraph style.','Add an image frame, place a picture and fit it proportionally.','Create a two-column text frame for the details.','Check spacing and alignment with guides.','Export the page as a PDF.']],
 ['design-3','design','Beginner','Bouncing Ball Animation','Pencil2D or Synfig Studio','45 min','Animate a ball that bounces and loops.','Frames, timing, squash and stretch, and exporting.',['Set the canvas and a frame rate of 12 frames per second.','Draw the ball at the top in frame 1.','Place it at the bottom by frame 6 and flatten it slightly on contact.','Bring it back up by frame 12 so it loops.','Add a background and a shadow.','Play it back, adjust the timing and export.']],
 ['design-4','design','Beginner','Compose a Short Tune','LMMS','45 min','Compose an 8-bar tune with a drum loop and a melody.','Tempo, tracks, patterns, the piano roll and exporting audio.',['Set the tempo (for example 120 bpm).','Add a drum pattern in the Beat+Bassline editor.','Add a melody in the piano roll using notes from the C major scale.','Add a simple bass line.','Arrange the patterns in the Song editor for 8 bars.','Export the result as audio.']],
 ['robot-1','robot','Beginner','Traffic Light Controller','Tinkercad Circuits (online simulator)','45 min','Control red, yellow and green LEDs in sequence, with no hardware needed.','LEDs and resistors, digital output, delays and code blocks.',['In Tinkercad Circuits add an Arduino Uno and three LEDs with resistors.','Connect each LED to its own digital pin.','Use the Code blocks: red on for 5 seconds, then off.','Add green for 5 seconds and yellow for 2 seconds.','Start the simulation and adjust the timings.','Extension: add a pedestrian button.']],
 ['robot-2','robot','Intermediate','Smart Home Light Automation','Simulator (Tinkercad or PictoBlox)','60 min','Simulate an automatic room light that switches on when it gets dark, using an LDR light sensor.','Sensors, analog input, thresholds and conditions.',['Place an LDR (light sensor) and an LED in the simulator.','Read the light level from an analog pin.','If the level is below a threshold, switch the LED on; otherwise off.','Test different values to find a good threshold.','Add a manual override button.']],
 ['robot-3','robot','Advanced','Obstacle-avoiding Robot Logic','PictoBlox or Tinkercad (simulation first)','90 min','Program a robot to turn away when an ultrasonic sensor sees something close.','Distance sensors, if/else, motors and loops.',['Read the distance in a forever loop.','If the distance is under 15 cm, stop and turn right for half a second.','Otherwise drive forward.','Test the logic in a simulator first.','Tune the distance limit and the turn time.','On a real kit, check the motor wiring and use a proper battery pack.']],
 ['ai-1','ai','Intermediate','Face Detection and Emotion Detector','PictoBlox AI extension','60 min','Recognise faces and show a different emoji costume for each expression.','Using an AI extension, reading its output and the limits of detection.',['Add the Face Detection extension in PictoBlox.','Turn the camera on and analyse each video frame.','Check which expression the detector reports.','Switch the sprite costume for each expression.','Test with different faces and lighting, and note where it gets things wrong.']],
 ['ai-2','ai','Advanced','Hand Gesture Rock-Paper-Scissors','PictoBlox ML or Teachable Machine','90 min','Train a model from webcam images to recognise Rock, Paper and Scissors, then play against the computer.','Training data, classes, accuracy and using a model in a program.',['Open the machine-learning environment and create three classes.','Record about 50 samples of each gesture from different angles.','Train the model and check its accuracy.','Use the model in your program to read the player\'s gesture.','Let the computer pick at random and compare.','Show the winner and keep a score.']],
 ['ai-3','ai','Intermediate','Image Classifier with Teachable Machine','Teachable Machine (browser)','60 min','Teach the computer to tell two objects apart, then find out where it fails.','Training data, accuracy and why bias creeps in.',['Open Teachable Machine and start an Image Project.','Make two classes (for example pen and pencil) with 40 to 50 images each, on varied backgrounds.','Train the model and test it with new objects.','Add a third class called "nothing".','Note what confuses it, add more varied examples and compare the accuracy.','Write three sentences on why training data matters.']]
];
var ICT_SYL=[
 ['Graphic designing','Vector graphics: shapes, paths, colour, text and exporting images.','Inkscape','design-1'],
 ['Desktop publishing','Page layout with frames, styles, images and PDF output.','Scribus or similar','design-2'],
 ['Web page design and styling','HTML structure, then CSS to control colour, spacing and layout.','Text editor and browser','web-1,web-2,web-3'],
 ['Python programming','Variables, input, decisions, loops, lists and functions.','Python (IDLE or Thonny)','py-1,py-2,py-3,py-4,py-5,py-6'],
 ['Robotics','Circuits, sensors, actuators and the programs that control them.','Simulator or robot kit','robot-1,robot-2,robot-3'],
 ['Animation','Frames, timing and movement.','Pencil2D, Synfig or similar','design-3'],
 ['Database management','Tables, records, fields, keys and queries.','A database program such as LibreOffice Base',''],
 ['Cyber space','Safe, legal and responsible use of the internet.','No special tool','']
];
var ICT_TOOLS=[
 ['PictoBlox','Block coding with Python, AI/ML extensions and robots','Free to start (some features paid)','https://pictoblox.ai/'],
 ['Scratch','Block coding, games and animations','Free','https://scratch.mit.edu/'],
 ['Python','Text programming (Class 9 and 10 style)','Free','https://www.python.org/downloads/'],
 ['Thonny','A beginner-friendly Python editor','Free','https://thonny.org/'],
 ['Inkscape','Vector graphics and logos','Free, open source','https://inkscape.org/'],
 ['GIMP','Editing and painting photos','Free, open source','https://www.gimp.org/'],
 ['Scribus','Desktop publishing: posters and newsletters','Free, open source','https://www.scribus.net/'],
 ['LMMS','Composing music','Free, open source','https://lmms.io/'],
 ['Pencil2D','Hand-drawn 2D animation','Free, open source','https://www.pencil2d.org/'],
 ['Synfig Studio','2D animation with vectors','Free, open source','https://www.synfig.org/'],
 ['Tinkercad Circuits','Simulating electronics and Arduino with no hardware','Free account','https://www.tinkercad.com/circuits'],
 ['Teachable Machine','Training simple image, sound and pose models in the browser','Free','https://teachablemachine.withgoogle.com/'],
 ['MDN Web Docs','Reference for HTML and CSS','Free','https://developer.mozilla.org/en-US/docs/Learn_web_development']
];
var ICT_REF=[
 ['Python essentials',[['code','print("Hello")                  # show text\nname = input("Name: ")          # read text\nage = int(input("Age: "))       # turn text into a whole number\n\nif age >= 18:\n    print("Adult")\nelif age >= 13:\n    print("Teen")\nelse:\n    print("Child")\n\nfor i in range(1, 6):           # 1, 2, 3, 4, 5\n    print(i)\n\nscore = 0\nwhile score < 10:\n    score += 1\n\nmarks = [72, 85, 90]\nprint(sum(marks) / len(marks))  # average\n\ndef square(n):\n    return n * n'],['p','Indentation matters: the lines inside if, for, while and def must be indented the same amount. Use = to store a value and == to compare. Text and numbers cannot be added directly: convert with int() or str(). Common errors: IndentationError (spacing), NameError (a name that was never defined) and TypeError (mixing text and numbers).']],'Explain Python loops and lists with three small examples for a Class 10 student'],
 ['HTML and CSS essentials',[['code','<!DOCTYPE html>\n<html>\n  <head>\n    <title>My page</title>\n    <link rel="stylesheet" href="style.css">\n  </head>\n  <body>\n    <h1>Heading</h1>\n    <p>A paragraph with a <a href="https://example.com">link</a>.</p>\n    <img src="photo.jpg" alt="Describe the picture">\n    <ul><li>One</li><li>Two</li></ul>\n  </body>\n</html>'],['code','/* style.css */\nbody { font-family: sans-serif; background: #f5f5f5; }\nh1   { color: navy; }\n.card { padding: 16px; border: 1px solid #ccc; border-radius: 8px; }\n.row  { display: flex; gap: 12px; }'],['p','HTML says what things are; CSS says how they look. A class selector starts with a dot and matches any element with that class.']],'Explain the difference between HTML and CSS with a small example'],
 ['Number systems and units',[['p','Binary uses only 0 and 1. Place values from the right are 1, 2, 4, 8, 16, 32, 64, 128. So 1010 in binary is 8 + 2 = 10 in decimal.'],['p','To convert decimal to binary, divide by 2 again and again and read the remainders from bottom to top. For 13: 13 / 2 = 6 r 1, 6 / 2 = 3 r 0, 3 / 2 = 1 r 1, 1 / 2 = 0 r 1, giving 1101.'],['p','8 bits make 1 byte. In most school textbooks 1 KB = 1024 bytes, 1 MB = 1024 KB and 1 GB = 1024 MB.']],'Show me how to convert between binary and decimal with practice questions'],
 ['Flowcharts and algorithms',[['p','Oval: start or stop. Parallelogram: input or output. Rectangle: a step or calculation. Diamond: a yes/no decision. Arrows show the direction of flow.'],['code','Start\nRead a, b\nIf a > b then\n    print a\nElse\n    print b\nStop'],['p','An algorithm is a clear, step-by-step method that always ends. Check it by tracing it with small test values.']],'Give me practice problems that need a flowchart, with answers'],
 ['Networks and the internet',[['p','LAN: a network inside one building. WAN: a network across cities or countries, and the internet is the largest. A router joins networks and a switch connects devices in one network.'],['p','Every device on a network has an IP address. DNS turns a name such as example.com into an IP address. HTTP is how browsers fetch pages, and HTTPS adds encryption.']],'Explain how a web page reaches my phone, step by step'],
 ['Cyber safety and ethics',[['p','Use long, unique passwords and switch on two-step verification. Never share an OTP. Check the sender and the link before you click, because phishing messages create urgency or promise prizes.'],['p','Respect copyright: use work that is free to reuse and name the source. If someone bullies or threatens you online, save the evidence and tell a trusted adult.'],['p','In India you can report cyber crime at '+gdLink('https://cybercrime.gov.in/','cybercrime.gov.in')+' or call the helpline 1930.']],'Give me a checklist for staying safe online as a student'],
 ['Databases and spreadsheets',[['p','A table holds records (rows) made of fields (columns). A primary key is a field whose value is different for every record, such as an admission number. A query asks the database a question.'],['code','SELECT name, marks\nFROM students\nWHERE marks >= 80\nORDER BY marks DESC;'],['code','=SUM(B2:B6)\n=AVERAGE(B2:B6)\n=IF(B2>=35,"Pass","Fail")']],'Explain primary keys and simple SQL queries with a school example'],
 ['Free and open-source software',[['p','Free software gives users four freedoms: to run it for any purpose, to study and change how it works, to share copies and to share their changed versions. The programs you meet in school, such as Inkscape, GIMP and LMMS, work this way.'],['p','Licences set the rules. The GPL keeps software free for everyone who receives it. Creative Commons licences do the same job for pictures, music and writing.']],'Explain free and open-source software and why schools use it']
];
var ictCat='all',ictLvl='all',ICT_KEY='lfhs.ict.done',ictDone={};
try{ictDone=JSON.parse(localStorage.getItem(ICT_KEY)||'{}')||{}}catch(e){ictDone={}}
function ictSave(){try{localStorage.setItem(ICT_KEY,JSON.stringify(ictDone))}catch(e){}}
var ICT_CAT_NAME={};ICT_CATS.forEach(function(c){ICT_CAT_NAME[c[0]]=c[1]});
function ictProjects(){
  var n=Object.keys(ictDone).filter(function(k){return ictDone[k]}).length,all=ICT_PROJ.length;
  $('ictFilters').innerHTML='<div class="chip-row" role="group" aria-label="Project category">'+ICT_CATS.map(function(c){return '<button type="button" class="chip'+(ictCat===c[0]?' active':'')+'" data-ic="'+c[0]+'" aria-pressed="'+(ictCat===c[0])+'">'+c[1]+'</button>'}).join('')+'</div>'+
   '<div class="chip-row" style="margin-top:.5rem" role="group" aria-label="Level">'+ICT_LVLS.map(function(c){return '<button type="button" class="chip'+(ictLvl===c[0]?' active':'')+'" data-il="'+c[0]+'" aria-pressed="'+(ictLvl===c[0])+'">'+c[1]+'</button>'}).join('')+'</div>'+
   '<div class="gd-progress"><span>'+n+' of '+all+' projects marked done</span><span class="gd-bar"><i style="width:'+Math.round(n/all*100)+'%"></i></span></div>';
  var list=ICT_PROJ.filter(function(p){return(ictCat==='all'||p[1]===ictCat)&&(ictLvl==='all'||p[2]===ictLvl)});
  $('codingGrid').innerHTML=list.length?list.map(function(p){
    var done=!!ictDone[p[0]];
    return '<article class="gd-card" data-pid="'+p[0]+'"><div class="gd-meta"><span class="tag">'+esc(p[2])+'</span><span class="tag">'+esc(ICT_CAT_NAME[p[1]])+'</span></div>'+
     '<h4>'+esc(p[3])+'</h4><div class="gd-meta"><span>'+esc(p[4])+'</span><span>'+esc(p[5])+'</span></div><p>'+esc(p[6])+'</p>'+
     '<div class="gd-label">You will practise</div><p>'+esc(p[7])+'</p>'+
     '<details class="gd-det"><summary>Steps</summary><ol class="gd-steps">'+p[8].map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol></details>'+
     '<div class="gd-foot"><button type="button" class="btn btn-sm btn-outline gd-done" data-done="'+p[0]+'" aria-pressed="'+done+'">'+(done?'Done':'Mark done')+'</button><button type="button" class="btn btn-sm btn-primary" data-ask="'+esc('Help me build this ICT project step by step: '+p[3]+'. '+p[6])+'"><i class="fa-solid fa-wand-magic-sparkles"></i> Ask AI</button></div></article>';
  }).join(''):'<div class="empty" style="grid-column:1/-1"><p>No projects match these filters.</p></div>';
}
function ictSyllabus(){
  var rows=ICT_SYL.map(function(r){
    var pr=r[3]?r[3].split(',').map(function(id){var p=ICT_PROJ.filter(function(x){return x[0]===id})[0];return p?'<a href="#" data-goproj="'+id+'">'+esc(p[3])+'</a>':''}).join('<br>'):'Use the quick reference';
    return '<tr><td data-l="Topic">'+esc(r[0])+'</td><td data-l="What it covers">'+esc(r[1])+'</td><td data-l="Tool">'+esc(r[2])+'</td><td data-l="Practise with">'+pr+'</td></tr>';
  }).join('');
  $('ictSyllabusBox').innerHTML='<h3 class="section-title">Class 10 ICT at a glance</h3><p class="gd-note">Based on the topics of the 2025 Class 10 ICT textbook from SCERT Kerala and KITE: graphic designing, desktop publishing, web pages and CSS, Python, robotics, animation, databases, cyber space and software freedom. Chapter names and order can differ, so follow your own textbook. Robotics is now part of ICT for every Class 10 student in Kerala.</p>'+
   '<div class="gd-wrap"><table class="gd-tbl gd-stack"><thead><tr><th>Topic</th><th>What it covers</th><th>Tool</th><th>Practise with</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
   '<h3 class="section-title">Classes 8 and 9</h3><p class="gd-note">Coding moves from block-based tools in the lower classes to Python in the upper ones, and animation, music and digital design appear along the way. The new textbooks also introduce AI ideas. The Hub keeps ICT notes and papers for each class.</p>'+
   '<div class="chip-row"><a class="chip" href="'+nhash('8','ict','all')+'">Class 8 ICT resources</a><a class="chip" href="'+nhash('9','ict','all')+'">Class 9 ICT resources</a><a class="chip" href="'+nhash('10','ict','all')+'">Class 10 ICT resources</a></div>';
}
function ictTools(){
  $('ictToolsBox').innerHTML='<h3 class="section-title">Tools you will meet</h3><p class="gd-note">Many of these are free and open source, like the software on school computers, so you can install them at home. Always download from the official site.</p>'+
   '<div class="gd-wrap"><table class="gd-tbl gd-stack"><thead><tr><th>Tool</th><th>Used for</th><th>Cost</th><th>Official site</th></tr></thead><tbody>'+ICT_TOOLS.map(function(t){return '<tr><td data-l="Tool">'+esc(t[0])+'</td><td data-l="Used for">'+esc(t[1])+'</td><td data-l="Cost">'+esc(t[2])+'</td><td data-l="Official site">'+gdLink(t[3],'Open')+'</td></tr>'}).join('')+'</tbody></table></div>';
}
function ictRef(){
  $('ictRefBox').innerHTML='<div class="gd-ref">'+ICT_REF.map(function(r,i){
    return '<details'+(i===0?' open':'')+'><summary>'+esc(r[0])+'</summary><div class="gd-body">'+r[1].map(function(b){return b[0]==='code'?'<pre><code>'+esc(b[1])+'</code></pre>':'<p>'+b[1].replace(/&/g,'&amp;').replace(/<(?!\/?a[ >])/g,'&lt;')+'</p>'}).join('')+'<button type="button" class="btn btn-sm btn-outline" data-ask="'+esc(r[2])+'"><i class="fa-solid fa-wand-magic-sparkles"></i> Ask AI to explain</button></div></details>';
  }).join('')+'</div>';
}
var ictInited=false;
function renderCoding(){
  if(!ictInited){
    ictInited=true;ictSyllabus();ictTools();ictRef();gdTabs('ictTabs');
    document.getElementById('tab-coding').addEventListener('click',function(e){
      var c=e.target.closest('[data-ic]');if(c){ictCat=c.dataset.ic;ictProjects();return}
      var l=e.target.closest('[data-il]');if(l){ictLvl=l.dataset.il;ictProjects();return}
      var d=e.target.closest('[data-done]');if(d){var id=d.dataset.done;ictDone[id]=!ictDone[id];if(!ictDone[id])delete ictDone[id];ictSave();ictProjects();return}
      var g=e.target.closest('[data-goproj]');if(g){e.preventDefault();ictCat='all';ictLvl='all';$('ictTabs')._pick('ictProjects');ictProjects();
        var card=document.querySelector('#codingGrid [data-pid="'+g.dataset.goproj+'"]');if(card){var dt=card.querySelector('details');if(dt)dt.open=true;card.scrollIntoView({behavior:'smooth',block:'center'})}}
    });
  }
  ictProjects();
}

/* ======================= Career guidance ======================= */
function crOff(prefix,fb){for(var i=0;i<OFFICIAL.length;i++){if(OFFICIAL[i][0].indexOf(prefix)===0)return OFFICIAL[i][1]}return fb}
var CR_ROUTES=[
 ['Higher Secondary (Plus One and Plus Two)','2 years','SSLC pass (or equivalent)',gdLink('https://hscap.kerala.gov.in/','HSCAP single window'),'Science, Commerce or Humanities, then degree courses and entrance exams.'],
 ['VHSE (Vocational Higher Secondary)','2 years','SSLC pass',gdLink(crOff('VHSE','https://hscap.kerala.gov.in/'),'VHSE admission'),'Job-ready skills with a vocational certificate, and further study within the entrance rules.'],
 ['Polytechnic diploma','3 years (6 semesters)','SSLC pass',gdLink('https://polyadmission.org/','Polytechnic admission'),'Technician jobs, or lateral entry into the second year of B.Tech through a separate test.'],
 ['ITI (trade courses)','1 to 2 years, by trade','Class 8 or Class 10 pass, by trade',gdLink(crOff('ITI','https://dgt.gov.in/'),'ITI admission'),'A trade certificate, apprenticeships and jobs.']
];
var CR_STREAMS=[
 ['science','Science',
  'Physics and Chemistry with Mathematics, Biology, Computer Science or Electronics. Some schools also offer Statistics, Geology or Home Science.',
  'You enjoy experiments, problem solving and finding out how things work.',
  'Engineering and architecture, medicine and allied health, pharmacy, agriculture, B.Sc programmes, computer science and defence (NDA).',
  'Engineering entrance (KEAM, JEE Main) needs Mathematics. Medical entrance (NEET) needs Biology. Computer Science as a subject helps with B.Sc and BCA but does not replace Mathematics for engineering.'],
 ['commerce','Commerce',
  'Business Studies, Accountancy and Economics, plus a fourth subject such as Mathematics or Computer Application. Options vary by school.',
  'You like numbers, money, business and organising things.',
  'B.Com, BBA, banking and finance, economics, Chartered Accountancy (ICAI), Cost and Management Accountancy and Company Secretary courses, and integrated law degrees.',
  'CA, CMA and CS have their own Foundation, Intermediate and Final stages. Check the registration rules with ICAI, ICMAI and ICSI.'],
 ['humanities','Humanities',
  'History, Political Science, Economics, Sociology, Geography, Psychology and languages, in combinations that vary by school.',
  'You like reading, writing, debate and understanding people and society.',
  'BA programmes, integrated law (CLAT), journalism and media, teaching, social work, psychology, civil services (any degree) and design or fine arts through entrance tests.',
  'Humanities leads to as many careers as the other streams. Marks and entrance scores such as CUET decide admission to good colleges, so keep your grades strong.'],
 ['voc','Vocational (VHSE)',
  'A vocational course (for example in engineering, agriculture, health or commerce trades) with English and some core subjects, with a lot of practical work.',
  'You learn best by doing and want skills you can use early.',
  'Jobs with a skills certificate, and higher education where the course rules allow it.',
  'Entrance exams have subject conditions. Read the prospectus of each exam before you choose VHSE if a particular degree is your goal.']
];
var CR_INT=[
 ['exp','Experiments and how things work',{science:3,voc:1,poly:1}],
 ['math','Mathematics and puzzles',{science:2,commerce:1,poly:1}],
 ['bio','Biology, health and caring for others',{science:3,voc:1}],
 ['biz','Business, money and markets',{commerce:3}],
 ['soc','History, society and debate',{humanities:3}],
 ['hands','Building or repairing things by hand',{poly:3,iti:3,voc:2}],
 ['comp','Computers and building apps',{science:2,poly:2,commerce:1}],
 ['art','Art, design and media',{humanities:2,poly:1}],
 ['teach','Teaching and helping others learn',{humanities:2,science:1}],
 ['farm','Farming, nature and the environment',{science:2,voc:2}]
];
var CR_MATCH={science:['Science stream','Physics, Chemistry and Mathematics or Biology keep engineering, medicine and many degrees open.'],commerce:['Commerce stream','The base for B.Com, BBA and the CA, CMA and CS routes.'],humanities:['Humanities stream','Leads to BA, law, media, teaching and civil services.'],voc:['Vocational (VHSE)','Learn practical skills in two years and start working or study further.'],poly:['Polytechnic diploma','Three years of technical training, with a route into B.Tech through lateral entry.'],iti:['ITI trade course','A hands-on trade certificate in one or two years.']};
var CR_FIELDS=[
 ['Engineering and technology',['Plus Two with Physics, Chemistry and Mathematics','Entrance: KEAM (Kerala) and/or JEE Main','B.Tech (4 years)','Alternative: polytechnic diploma, then lateral entry to second-year B.Tech'],'https://cee.kerala.gov.in/','CEE Kerala'],
 ['Medicine and health',['Plus Two with Physics, Chemistry and Biology','Entrance: NEET UG','MBBS, BDS, BAMS, BHMS and veterinary courses','Nursing and other allied health courses have their own admission routes'],'https://neet.nta.nic.in/','NEET UG'],
 ['Pharmacy',['Plus Two with Physics, Chemistry and Mathematics or Biology','B.Pharm (4 years) through KEAM','D.Pharm is a shorter option after Plus Two'],'https://cee.kerala.gov.in/','CEE Kerala'],
 ['Computing and IT',['Plus Two (Science, or Commerce with Mathematics for some courses)','B.Tech Computer Science through KEAM or JEE Main','Or B.Sc Computer Science / BCA through university or CUET admission','Then jobs, MCA or M.Tech'],'https://cuet.nta.nic.in/','CUET UG'],
 ['Architecture and design',['Architecture: Plus Two with Mathematics, then NATA (or JEE Main Paper 2) for B.Arch (5 years)','Design: entrance tests such as NIFT or NID after Plus Two','A portfolio of your own work helps'],'https://www.nata.in/','NATA'],
 ['Law',['Any stream','Entrance: CLAT (and some university tests)','5-year integrated BA LLB or B.Com LLB','Or any degree first, then a 3-year LLB'],'https://consortiumofnlus.ac.in/','CLAT'],
 ['Commerce, accounting and finance',['Plus Two Commerce is the natural base, but other streams can join','B.Com or BBA','Professional courses: CA (ICAI), CMA (ICMAI), CS (ICSI) with Foundation, Intermediate and Final stages'],'https://www.icai.org/','ICAI'],
 ['Teaching',['After Plus Two: D.El.Ed for primary level','After a degree: B.Ed for higher classes','Then the teacher eligibility test (KTET or CTET) for the level you want'],'https://keralapareekshabhavan.in/','Kerala Pareeksha Bhavan'],
 ['Defence services',['After Plus Two: the NDA exam (UPSC) for the Army, Navy and Air Force','Navy and Air Force wings need Physics and Mathematics','After a degree: CDS and other entries','Check the age and fitness rules in the UPSC notice'],'https://upsc.gov.in/','UPSC'],
 ['Civil services and public service',['Any degree for the UPSC Civil Services exam (Prelims, Mains and Interview)','Kerala PSC runs state recruitment at SSLC, Plus Two and degree levels','Start with reading, writing and current affairs'],'https://www.keralapsc.gov.in/','Kerala PSC'],
 ['Agriculture and forestry',['Plus Two with Physics, Chemistry and Biology (or Mathematics)','B.Sc (Hons) Agriculture at Kerala Agricultural University through KEAM','Veterinary science goes through NEET UG'],'https://kau.in/','KAU'],
 ['Skilled trades and technical jobs',['ITI (1 to 2 years) or VHSE','Apprenticeships and jobs','A diploma (3 years) for technician roles','ITI and diploma holders can often continue to further study through lateral routes'],'https://dgt.gov.in/','DGT']
];
var CR_EXAMS=[
 ['KEAM','Engineering, pharmacy, agriculture and more (architecture with NATA)','After Plus Two','CEE Kerala','https://cee.kerala.gov.in/'],
 ['NEET UG','MBBS, BDS, AYUSH and veterinary','After Plus Two (Physics, Chemistry, Biology)','NTA','https://neet.nta.nic.in/'],
 ['JEE Main','NITs, IIITs and other engineering and architecture colleges','After Plus Two (Physics, Chemistry, Mathematics)','NTA','https://jeemain.nta.nic.in/'],
 ['CUET UG','Undergraduate programmes in central and many other universities','After Plus Two','NTA','https://cuet.nta.nic.in/'],
 ['CLAT','Integrated law degrees at National Law Universities','After Plus Two','Consortium of NLUs','https://consortiumofnlus.ac.in/'],
 ['NATA','B.Arch (architecture)','After Plus Two','Council of Architecture','https://www.nata.in/'],
 ['NDA','Army, Navy and Air Force officer training','After Plus Two','UPSC','https://upsc.gov.in/'],
 ['CA Foundation','Chartered Accountancy','Register after Class 10, take the exam after Class 12 (check ICAI rules)','ICAI','https://www.icai.org/']
];
var CR_PLAN=[
 ['Class 10',['Learn the four routes above and what each leads to.','Talk to teachers, family and people who work in fields you like.','Note the HSCAP, VHSE, polytechnic and ITI dates and documents early.']],
 ['Plus One',['Settle into your subjects and build strong basics in each.','Read the prospectus of the entrance exams you may want.','Try small projects, clubs or courses in your area of interest.']],
 ['Plus Two',['Balance board exams and entrance preparation with a weekly plan.','Apply on time, and keep copies of every form and fee receipt.','Make a shortlist of courses and colleges, with a safe option and a stretch option.']],
 ['After Plus Two',['Attend counselling or admission rounds and read each allotment carefully.','Check approvals, fees and the course details before you pay or confirm.','Keep a backup plan, such as a repeat attempt or a related course.']]
];
var CR_ASK=['Is the course approved by the right body (for example AICTE, NMC, UGC or the state university)?','What do recent graduates do after the course?','What is the full cost, including hostel, exam and lab fees?','Is the course content recent, and are there projects or internships?','How far is it, and what is the daily travel or hostel situation?'];
var CR_AID=[
 ['National Scholarship Portal','Central and some state scholarship schemes, including the National Means-cum-Merit Scholarship.','https://scholarships.gov.in/'],
 ['INSPIRE Scholarship (SHE)','Support for students who take up natural and basic sciences after Class 12, based on their board results.','https://online-inspire.gov.in/'],
 ['State scholarships and fee concessions','Ask your school office and the Kerala government notices about schemes for eligible categories.','']
];
var crSel={},crInited=false;
function crRoutes(){
  $('routeTable').innerHTML='<div class="gd-wrap"><table class="gd-tbl gd-stack"><thead><tr><th>Route</th><th>Length</th><th>Open to</th><th>Apply through</th><th>Usually leads to</th></tr></thead><tbody>'+CR_ROUTES.map(function(r){return '<tr><td data-l="Route">'+esc(r[0])+'</td><td data-l="Length">'+esc(r[1])+'</td><td data-l="Open to">'+esc(r[2])+'</td><td data-l="Apply through">'+r[3]+'</td><td data-l="Usually leads to">'+esc(r[4])+'</td></tr>'}).join('')+'</tbody></table></div>'+
   '<p class="gd-note" style="margin-top:.7rem">A 2026 state decision lets diploma and ITI holders join degree programmes without Plus Two. Check the university notices for how it applies to you.</p>';
}
var crStream='science';
function crStreams(){
  var s=CR_STREAMS.filter(function(x){return x[0]===crStream})[0];
  $('streamBox').innerHTML='<h3 class="section-title">The four streams</h3><p class="gd-note">Subject combinations differ from school to school. The HSCAP prospectus lists what each school offers.</p>'+
   '<div class="chip-row" role="group" aria-label="Stream">'+CR_STREAMS.map(function(x){return '<button type="button" class="chip'+(crStream===x[0]?' active':'')+'" data-st="'+x[0]+'" aria-pressed="'+(crStream===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
   '<div class="gd-panel" style="margin-top:.9rem"><h4>'+esc(s[1])+'</h4><div class="gd-split"><div><h5>Subjects</h5><p>'+esc(s[2])+'</p><h5>Good fit if</h5><p>'+esc(s[3])+'</p></div><div><h5>Doors it opens</h5><p>'+esc(s[4])+'</p><h5>Keep in mind</h5><p>'+esc(s[5])+'</p></div></div></div>'+
   '<h3 class="section-title">Not sure where to start?</h3><p class="gd-note">Pick the things you enjoy. This is a conversation starter for you, your family and your teachers, not a test.</p>'+
   '<div class="gd-pick" id="crPick">'+CR_INT.map(function(i){return '<button type="button" data-in="'+i[0]+'" aria-pressed="'+(!!crSel[i[0]])+'">'+esc(i[1])+'</button>'}).join('')+'</div><div class="gd-result" id="crResult" aria-live="polite"></div>';
  crResult();
}
function crResult(){
  var sc={};CR_INT.forEach(function(i){if(crSel[i[0]])Object.keys(i[2]).forEach(function(k){sc[k]=(sc[k]||0)+i[2][k]})});
  var keys=Object.keys(sc).sort(function(a,b){return sc[b]-sc[a]}).slice(0,3),el=$('crResult');
  el.innerHTML=keys.length?'Worth a closer look:<ul>'+keys.map(function(k){return '<li><strong>'+esc(CR_MATCH[k][0])+'.</strong> '+esc(CR_MATCH[k][1])+'</li>'}).join('')+'</ul>':'Choose one or more interests to see suggestions.';
}
function crFields(){
  $('fieldBox').innerHTML='<h3 class="section-title">Careers and how to get there</h3><p class="gd-note">Each card shows a typical route in Kerala. Rules, marks and dates change every year, so confirm them on the official site.</p>'+
   '<div class="gd-grid">'+CR_FIELDS.map(function(f){return '<article class="gd-card"><h4>'+esc(f[0])+'</h4><ol class="gd-steps">'+f[1].map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ol><div class="gd-foot">'+gdLink(f[2],'<span class="btn btn-sm btn-outline">Official: '+esc(f[3])+'</span>')+'<button type="button" class="btn btn-sm btn-primary" data-ask="'+esc('Explain the career path for '+f[0]+' after Class 10 in Kerala, step by step.')+'"><i class="fa-solid fa-wand-magic-sparkles"></i> Ask AI</button></div></article>'}).join('')+'</div>'+
   '<h3 class="section-title">Entrance exams at a glance</h3><div class="gd-wrap"><table class="gd-tbl gd-stack"><thead><tr><th>Exam</th><th>For</th><th>Taken</th><th>Conducted by</th><th>Site</th></tr></thead><tbody>'+CR_EXAMS.map(function(x){return '<tr><td data-l="Exam">'+esc(x[0])+'</td><td data-l="For">'+esc(x[1])+'</td><td data-l="Taken">'+esc(x[2])+'</td><td data-l="Conducted by">'+esc(x[3])+'</td><td data-l="Site">'+gdLink(x[4],'Open')+'</td></tr>'}).join('')+'</tbody></table></div>'+
   '<p class="gd-note" style="margin-top:.7rem">Syllabus, dates, age limits and minimum marks change. Always read the current notification.</p>';
}
function crPlan(){
  $('planBox').innerHTML='<h3 class="gd-h section-title">A simple plan from Class 10</h3><ol class="gd-plan">'+CR_PLAN.map(function(p){return '<li><h4>'+esc(p[0])+'</h4><ul>'+p[1].map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></li>'}).join('')+'</ol>'+
   '<h3 class="gd-h section-title">Questions to ask about any college or course</h3><ul class="gd-steps" style="margin-bottom:.4rem">'+CR_ASK.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul>'+
   '<h3 class="gd-h section-title">Help with costs</h3><div class="gd-grid">'+CR_AID.map(function(a){return '<article class="gd-card"><h4>'+esc(a[0])+'</h4><p>'+esc(a[1])+'</p>'+(a[2]?'<div class="gd-foot">'+gdLink(a[2],'<span class="btn btn-sm btn-outline">Official site</span>')+'</div>':'')+'</article>'}).join('')+'</div>';
}
function careersInit(){
  if(crInited)return;crInited=true;crRoutes();crStreams();crFields();crPlan();gdTabs('careerTabs');
  document.getElementById('tab-careers').addEventListener('click',function(e){
    var s=e.target.closest('[data-st]');if(s){crStream=s.dataset.st;crStreams();return}
    var i=e.target.closest('[data-in]');if(i){var id=i.dataset['in'];crSel[id]=!crSel[id];i.setAttribute('aria-pressed',String(!!crSel[id]));crResult()}
  });
}
