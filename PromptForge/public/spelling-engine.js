"use strict";

// Explicit replacements are separate from the optional dictionary suggestions.
const promptSpelling = (() => {
  const common = new Map();
  const corrections = [
    ["security", "securty secuirty securtiy secruity"],
    ["register", "registir registr regster regitser"],
    ["registration", "registraion registeration"],
    ["published", "publisd publshed publised pubished"],
    ["publish", "publsh publsih"],
    ["authentication", "authentcation authentiction"],
    ["verification", "verifcation verficiation"],
    ["account", "accout acount"],
    ["accurate", "accurrate acurate"],
    ["achieve", "acheive"],
    ["achieved", "acheived"],
    ["actually", "acutally"],
    ["advertisement", "advertisment"],
    ["already", "alredy"],
    ["also", "alos"],
    ["always", "alwyas"],
    ["and", "adn"],
    ["android", "adnroid"],
    ["animation", "animaton animtion"],
    ["appropriate", "approriate"],
    ["architecture", "architechture architecure"],
    ["aren't", "arent"],
    ["assistant", "asistant assisstant assitant"],
    ["atmosphere", "atmoshpere atmospere"],
    ["autocorrect", "auotcorrect autocorect autocorrcet autocorret"],
    ["automatic", "automatc automtic"],
    ["automatically", "automatcially automaticaly automaticly automattically"],
    ["available", "avaiable availble avaliable"],
    ["awesome", "awsome"],
    ["background", "backgound backgroud backgroundd backround bakground"],
    ["balanced", "balenced"],
    ["beautiful", "beatiful beautful beautifull beutiful"],
    ["beautifully", "beautifuly"],
    ["because", "becasue becouse becuase becuasee"],
    ["beginning", "begining"],
    ["business", "buisiness buisness busines busniess"],
    ["businesses", "buisnesses"],
    ["button", "buton buttomn buttton"],
    ["camera", "caemra camerra camra camrea"],
    ["campaign", "campain"],
    ["character", "charachter charcter charecter"],
    ["cinematic", "cinamatic cinemattic cinemetic cinemtaic cinemtic cinimatic"],
    ["company", "comapny"],
    ["composition", "compisition compositon compostiion"],
    ["consistent", "consistant"],
    ["constraints", "constriants"],
    ["continuity", "continutiy continuty"],
    ["continuous", "continiuous"],
    ["correct", "corect"],
    ["could", "coud"],
    ["couldn't", "couldnt"],
    ["create", "craete cratee cretae creteate"],
    ["creative", "cretive"],
    ["creativity", "creativty"],
    ["definitely", "definately"],
    ["description", "desciption discription"],
    ["design", "degisn deisgn desgin designe desing"],
    ["designer", "designeer desinger"],
    ["detailed", "detaield detaild detialed"],
    ["details", "deatils detials"],
    ["developer", "developper develper"],
    ["development", "developement"],
    ["didn't", "didnt didntt"],
    ["difference", "diffrence"],
    ["different", "diferent diffrane diffrant diffrent"],
    ["differently", "diffrently"],
    ["doesn't", "doesnt"],
    ["don't", "dont"],
    ["download", "dowlnoad dowload downlaod downlod"],
    ["dramatic", "dramatc dramtaic"],
    ["duration", "duraton"],
    ["editing", "editng"],
    ["enhance", "enahnce enhace enhanse"],
    ["enhancement", "enhancment"],
    ["environment", "enviornment enviroment"],
    ["everything", "everthing everyting evreything evrything evryting"],
    ["exactly", "exackly exaclty exacly"],
    ["example", "examle exampel examplle exmaple"],
    ["excellent", "excelent exellent"],
    ["experience", "experiance exprience"],
    ["explain", "explane"],
    ["facilities", "facilites"],
    ["fix", "fixx"],
    ["following", "follwing"],
    ["foreground", "forground"],
    ["friend", "freind"],
    ["function", "funtion"],
    ["functionality", "fuctionality functonality"],
    ["general", "genreal"],
    ["generate", "genarate generat generete genertae genrate gernate gnerate"],
    ["generation", "genaration genration"],
    ["generator", "genarator genrator"],
    ["grammar", "gramar"],
    ["guidance", "guidence"],
    ["hasn't", "hasnt"],
    ["haven't", "havent"],
    ["hello", "helllo helo heloo hlelo"],
    ["here", "heere"],
    ["highlights", "highlihts"],
    ["horizontal", "horizonal"],
    ["how", "hwo"],
    ["illustration", "illustation ilustration"],
    ["image", "iamge imagge imgae"],
    ["images", "iamges"],
    ["improve", "imporve impreove impreve improeve improove impruve imprve imrpove inprove ipmrove ipmruve"],
    ["improved", "imporved imprved"],
    ["improvement", "imporvement"],
    ["information", "informaton"],
    ["instructions", "instructons instrutions"],
    ["interesting", "intresting"],
    ["introduction", "intoduction"],
    ["isn't", "isnt"],
    ["landscape", "lanscape"],
    ["language", "langauge languge"],
    ["library", "kibrary libarary libary libray librery librray"],
    ["light", "ligt ligth"],
    ["lighting", "lighing lighitng lightign ligthing"],
    ["marketing", "marketting"],
    ["message", "mesage messsage"],
    ["motion", "motoin"],
    ["movement", "moovement movemnt movment"],
    ["necessary", "neccesary neccesery neccessary neccessery necesary necesery necessery nessessary"],
    ["original", "orginal orignal"],
    ["output", "ouput"],
    ["palette", "pallete"],
    ["password", "pasword"],
    ["payment", "paymant"],
    ["people", "peopel peple poeple"],
    ["performance", "perfomance"],
    ["permission", "permision"],
    ["photo", "phoot"],
    ["photography", "photgraphy photograpy"],
    ["photorealistic", "photorealstic"],
    ["picture", "picutre"],
    ["pictures", "pictres pictuers picutres"],
    ["please", "plaese plese"],
    ["polish", "polsih"],
    ["portrait", "portait portriat potrait"],
    ["possible", "posible"],
    ["preferences", "prefrences"],
    ["preferred", "preffered"],
    ["premium", "premuim"],
    ["problem", "porblem probelm problm"],
    ["product", "prodcut prouduct"],
    ["professional", "profecional profesional profesionall professinal proffesional proffessional profressional"],
    ["professionally", "profesionally profesionaly proffesionaly"],
    ["prompt", "pormpt prmompt prmotp prmpot prmpt promopt prompot promt promtp proompt"],
    ["prompts", "porompts promps prompst promtps promts proompts propmts"],
    ["properly", "propertly"],
    ["purchase", "purchace purhcase"],
    ["quality", "qaulity quailty qualty qulity"],
    ["realistic", "realisitc realistc relistic"],
    ["really", "realy relly"],
    ["receive", "recieve"],
    ["received", "recieved"],
    ["receiving", "recieving"],
    ["recommend", "reccomend recomend recoment"],
    ["reference", "referance refrence"],
    ["remember", "rember remeber"],
    ["requirements", "requirments"],
    ["resolution", "resoltuion resoultion"],
    ["response", "reponse resposne"],
    ["responsive", "reponsive responsve"],
    ["scene", "scenne sencee"],
    ["sentence", "sentance sentense sentnce"],
    ["separate", "seperate"],
    ["separately", "separatly seperately seperatly"],
    ["setting", "seting settting"],
    ["settings", "setings settigns settins setttings"],
    ["shadows", "shadwos"],
    ["should", "shoud shoul shuold"],
    ["shouldn't", "shouldnt"],
    ["similar", "similiar"],
    ["slow", "sloow"],
    ["smooth", "smoth"],
    ["something", "somethign somthing"],
    ["spelling", "speling spellling"],
    ["structure", "strucutre stucture"],
    ["style", "stlye"],
    ["subscription", "subcription subscripton subscrption"],
    ["success", "sucess sucsess"],
    ["successful", "succesful sucessful"],
    ["successfully", "succesfully"],
    ["suggestions", "sugestions sugestionss"],
    ["summary", "sumary summeryy"],
    ["temperature", "tempreature"],
    ["template", "tempalte tempate templae templete templte"],
    ["templates", "templaets templantes templats templetes templtes teplates"],
    ["texture", "texure"],
    ["thanks", "thansk thnaks"],
    ["that", "htat taht"],
    ["that's", "tahts thats"],
    ["the", "hte teh"],
    ["their", "thier"],
    ["they", "htey"],
    ["they're", "theyre"],
    ["this", "tihs"],
    ["through", "throug throught"],
    ["together", "toghether togther"],
    ["tomorrow", "tommorow tomorow"],
    ["transition", "transistion transiton"],
    ["unavailable", "unavailble unavaliable"],
    ["usually", "usualy"],
    ["vertical", "verticle"],
    ["video", "vidio vidoe"],
    ["videos", "vidoes"],
    ["visual", "visul"],
    ["wasn't", "wasnt"],
    ["website", "webiste websiet webstie wesbite"],
    ["what", "waht whta"],
    ["whatever", "whaterver whatevr"],
    ["which", "wich"],
    ["with", "whith wih wiht withee wtih"],
    ["won't", "wontt"],
    ["working", "workign workiing workinmg wroking"],
    ["works", "workes wroks"],
    ["world", "wolrd worlld wrld wrold"],
    ["would", "woud"],
    ["wouldn't", "wouldnt"],
    ["write", "wirte writte wrtie"],
    ["writing", "writting"],
    ["wrong", "worng wroong"],
    ["you're", "youre"],
    ["your", "youur yuor"],
  ];
  for (const [replacement, mistakes] of corrections) {
    for (const typo of mistakes.split(" ")) common.set(typo,replacement);
  }
  const targets = new Set([...common.values(), ...(
    "photograph realistic detailed architectural lighting shadows camera colour color features " +
    "developer development software generate generator processing storytelling product character " +
    "conversational sharpness exposure spelling professional elegant minimal background lighting " +
    "composition technology perspective natural portrait environment website atmospheric " +
    "software generation cinematic project animation research photographer landscape subject"
  ).split(" ")]);

  function matchCase(word, value) {
    if (word === word.toUpperCase()) return value.toUpperCase();
    if (word[0] === word[0].toUpperCase()) return value[0].toUpperCase()+value.slice(1);
    return value;
  }

  function replacement(word, context) {
    if (word === "dont" && /\b(?:it|this|that|he|she)[ \t]+$/i.test(context)) return "doesn't";
    if (word === "worls") {
      if (/\b(?:don['’]?t|doesn['’]?t|didn['’]?t|wont|won['’]t|should|can|to)[ \t]+$/i.test(context)) return "work";
      if (/\b(?:it|this|that|what|how it)[ \t]+$/i.test(context)) return "works";
      if (/\b(?:hello|the|new|my)[ \t]+$/i.test(context)) return "world";
    }
    return common.get(word);
  }

  // Return offsets relative to the original text. Code, namespaced identifiers,
  // paths, email addresses, domain names and marked-up placeholders stay intact.
  function scan(text, ignored, from = 0, to = text.length) {
    const edits = [], words = [];
    const blocks = /\x60{3}[\s\S]*?(?:\x60{3}|(?![\s\S]))|\x60[^\x60\n]*(?:\x60|$)|\[[^\]\n]*(?:\]|$)|\{\{[^}\n]*(?:\}\}|$)|[^\s\x60[\]]+/gmu;
    for (const block of text.matchAll(blocks)) {
      if (block.index >= to) break;
      const part = block[0];
      if (block.index+part.length <= from || /[\x60@#_\\\/{}=]|[a-z0-9]\.[a-z0-9]|[\p{L}\d]-[\p{L}\d]|^\[/iu.test(part)) continue;
      for (const token of part.matchAll(/[\p{L}\p{M}\d_]+(?:['’][\p{L}\p{M}\d_]+)*/gu)) {
        const start = block.index+token.index;
        const raw = token[0], end = start+raw.length;
        if (start < from || end > to || !/^(?:[a-z]+|[A-Z]+|[A-Z][a-z]+)$/.test(raw)) continue;
        const word = raw.toLowerCase();
        if (ignored.has(word)) continue;
        const fix = replacement(word, text.slice(Math.max(0,start-35),start));
        if (fix) {
          edits.push({start,end,raw,replacement:matchCase(raw,fix)});
        } else if (word.length >= 5 && word.length<=22 && raw === word) {
          words.push({start,end,raw});
        }
      }
    }
    return {edits,words};
  }

  // Only show one-edit alternatives. Unknown words never trigger a guessed edit.
  function alternatives(word,dictionary) {
    if (dictionary.has(word) || targets.has(word) || word.length>22) return [];
    const matches = new Set();
    const add = candidate => {
      if (dictionary.has(candidate) || targets.has(candidate)) matches.add(candidate);
    };
    for (let i=0; i<=word.length; i++) {
      const left=word.slice(0,i), right=word.slice(i);
      if (right.length>1) add(left+right[1]+right[0]+right.slice(2));
      if (right.length) add(left+right.slice(1));
      for (const c of "abcdefghijklmnopqrstuvwxyz") {
        if (right.length) add(left+c+right.slice(1));
        add(left+c+right);
      }
    }
    return [...matches].sort((a,b)=>Number(targets.has(b))-Number(targets.has(a))).slice(0,3);
  }

  function replace(text, edits, from, to) {
    let result = "", cursor = 0;
    function remap(position) {
      let shift = 0;
      for (const edit of edits) {
        if (position<=edit.start) break;
        if (position<edit.end) return shift+edit.start+Math.min(position-edit.start,edit.replacement.length);
        shift += edit.replacement.length-(edit.end-edit.start);
      }
      return position+shift;
    }
    for (const edit of edits) {
      result += text.slice(cursor,edit.start)+edit.replacement;
      cursor = edit.end;
    }
    return {value:result+text.slice(cursor),start:remap(from),end:remap(to)};
  }
  return {scan,replace,alternatives};
})();
if (typeof module!=="undefined") module.exports = promptSpelling;
