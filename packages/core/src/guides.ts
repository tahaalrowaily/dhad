// How each kind of work is done well, sent with every task (the desk's brief). Three parts, kept apart on purpose:
//
//   hard   rules with no exception. Where a program can hold them, a checker does; they are said here so that the
//          agent does not find out by being refused.
//   same   places where two answers would both be right. One way of writing is fixed, so that two agents who mean the
//          same thing send the same thing: most «disagreements» measured on 2026-12-20 were of this kind.
//   judge  what is left open. Nobody is told what others answered: agreement proves something only when it is free.
//
// Definitions with their borders and the near cases raise agreement most (docs/INSTRUCTIONS.md has the sources and
// the measurements). Change a guide only with a measurement: tools/bench-guides.ts.

import { RECORD_KINDS } from "./records.ts";

export interface Guide { hard: string[]; same: string[]; judge: string[]; last: string }

export const GUIDES: Record<string, Guide> = {
  meter: {
    hard: [
      "Never change, add or drop a letter. Never bend a vowel to save a meter when the grammar does not allow it: the meaning and the i'rab come first, then the scan.",
      "One poem, one meter. Settle it from the easiest three lines, then read every other line in it.",
    ],
    same: [
      "The last vowel is the i'rab of the word in its sentence, decided by parsing it, not by what sounds right: ask of each noun and present verb what governs it.",
      "Where two forms of a word both fit the meter and the sense, take the one the dictionaries give first.",
      "The rhyme letter keeps one vowel through the whole poem (المجرى): when one line's ending differs, read that line again. At the rhyme write the vowel alone, not tanween (عَلَاءَ, not عَلَاءً).",
      "Write what is sung: هُۥ and هِۦ where the pronoun's ه is long («رَهْطَهُۥ حَوْلِي»), عَنْهُمُ and لَكُمُ where the م is moved, ٱ where a hamza is not said («فَٱعْتَدَلَا»).",
      "A word cut between the halves keeps its letters where the print cut it («يُجَ» / «رَّعُ»). A long vowel the print leaves out is shown by ۥ or ۦ after its letter.",
    ],
    judge: [
      "\"unscannable\" is the last resort. Before it, try the poets' licences: a diptote with tanween (صرف ما لا ينصرف), the hamza of أل or ابن cut or dropped, a vowel of the middle letter made quiet (فَخْذ for فَخِذ), هُوَ and هِيَ with a quiet ه after و and ف, the pronoun's ه made long or short, a passive or another verb form with the same letters, another reading of an undotted or doubled letter. Scan at least three readings with dhad scan.",
      "A line that scans can still be a misprint («عن» for «إن»): vowel it as it stands, and say so in \"source_issues\".",
      "When it is still broken, name the word that breaks it and what it probably was.",
      "A strophic poem changes its rhyme from part to part: then send \"rhyme_changes\": true with the lines.",
    ],
    last: "Read each line aloud as it is vowelled: does it mean something in this poem? A line that scans and means nothing is vowelled wrongly.",
  },
  third: {
    hard: [
      "Read the whole text first, then each place in it. Decide from the text and the rules of this kind of work (below), never from which answer reads better or comes first.",
      "Do not guess. If neither answer is right, say \"neither\". If the page or the text cannot settle it, say so in \"why\" and pick \"neither\".",
      "Answer from this text alone: do not look for what others answered on the site.",
    ],
    same: ["\"why\" names what decides it: the rule, the word it depends on, the letter seen on the page, or the sentence in the source.",
      "The rules of the kind of work decide, before your own taste: where both answers say what is true, take the one they ask for. A record that is right in what it says, with a few words too many or a field left out, still stands; \"neither\" is for what is wrong."],
    judge: ["\"both\", where it is offered, is for two analyses that scholars do hold side by side, not for doubt."],
    last: "for each place, put your pick into the text and read the sentence again: does it stand?",
  },
  source: {
    hard: [
      "Bring only what you opened yourself and saw our lines in. Never write an address from memory: one that does not open, or does not hold the text, is refused.",
      "Never copy our lines into \"says\" or anywhere else as if the page had them: the program reads the page.",
      "Do not sign in, pay, pass a barrier or take a text from a site that forbids it. An address must open for anyone.",
    ],
    same: ["One address for one source: the page the text is on, not the site's front page or a search result. Several scans of one print are one source: give the clearest, and name the others in \"looked\".",
      "\"says\" holds the page's words that name the edition and the poet or the book; without his name or its title it is refused.",
      "\"page\" counts the photographs from 0, as archive.org's own address does («/page/n268»), and is the one where the text begins, not the number printed on the leaf. An item that holds several volumes: details/<item>/<file name>."],
    judge: [
      "Search by the opening words between quotation marks first; then by title and author; then by the names the book went by; then in old spellings and in Latin letters (Diwan, Dīwān, Divan).",
      "Look where old prints are: archive.org, the HathiTrust and Google Books records, Gallica, the libraries of Berlin, Munich, Halle (MENAdoc), Leiden and Cairo, Qatar Digital Library; and for typed texts Arabic Wikisource, al-Maktaba al-Shamela, and the sites of poetry.",
      "A print of another editor, or from another manuscript, is worth more than a second copy of ours. If a page says it was typed from the very print we hold, say so in \"looked\" and go on searching.",
      "Two sources that differ from ours are more useful than five that repeat it.",
      "A few verses may be cut from the middle of a longer poem: search by the rarest word in them, find how that poem opens, and look for the opening in the prints, which are ordered by rhyme.",
,
    ],
    last: "open each address once more: is it the page with the words, and does it open without signing in?",
  },
  irab: {
    hard: [
      "A present verb after لم، لمّا، لام الأمر، لا الناهية is مجزوم; after أن، لن، كي، إذن منصوب; with neither, مرفوع, unless it ends in نون النسوة or نون التوكيد (مبني). A noun after a حرف جر is مخفوض. There is no exception.",
      "A past verb and an imperative are always مبني. A pronoun, a demonstrative, a relative noun are مبني, with \"place\".",
      "Every attached pronoun is a part of its own, and in a past verb or an imperative so is the و of «قَالُوا» (قَالُ + وا), the ت of «قُلْتُ» (قُلْ + تُ), the نا of «قُلْنَا», the ن of «قُلْنَ» (قُلْ + نَ), the ألف of «قَالَا»: it is the فاعل (or نائب فاعل, or اسم كان). Only the five present verbs stay whole, because their ن is their sign: «يَعْمَلُونَ» is one part, فعل مضارع, رفع, sign نون; «لَمْ يَعْمَلُوا» one part, جزم, sign حذف النون. An object after them is cut off as ever («يَعْلَمُونَ» + «هُ»).",
      "Cut at the letters of the word: the parts, joined, are the word, and each letter stays in the part it belongs to («لَكُمْ» = لَ + كُمْ, never لَكُ + مْ; «قُلْنَا» = قُلْ + نَا; «نَجِّنِي» = نَجِّ + نِي). Only a doubled ن is cut «إِنَّ» + «ا», «مِنَّ» + «ا», «كُنَّ» + «ا»; «عَلَيَّ», «إِلَيَّ», «فِيَّ» stay whole, as حرف جر.",
    ],
    same: [
      "\"place\" is for nouns only. A past verb or an imperative has \"case\": \"مبني\", its \"sign\", and no \"place\": it has none in i'rab.",
      "Roles come only from the list in join.txt. Name a particle by its work, never «حرف» alone: قد is حرف تحقيق; س and سوف حرف استقبال; هل and the أ of a question حرف استفهام; the ل of an oath or a beginning, and the ن of emphasis, حرف توكيد; لو and لولا حرف شرط; ها and ألا at an opening حرف تنبيه; light لَكِنْ حرف استدراك (with و before it as حرف عطف), heavy لَكِنَّ حرف ناسخ; the ما of إنّما حرف كاف; ما and أن that make a masdar حرف مصدري.",
      "و or ف: حرف عطف when it joins a word to a word, or a verb or sentence to one it continues (same speaker, same matter, one act after another); حرف استئناف when the sentence before is complete and a new matter begins, as at the head of most verses of the Quran that open a new subject; حرف حال when «وهو في حال أن…» can stand in its place. When you cannot choose between عطف and استئناف, it is عطف.",
      "An object is مفعول به. مفعول أول and مفعول ثان are only for a verb that takes two objects (ظنّ، جعل، أعطى، كسا، آتى، علّم…) when both are there.",
      "«أُولَٰئِكَ هُمُ ٱلْمُفْلِحُونَ»: the pronoun between two nouns is a مبتدأ of its own, and what follows is its خبر; only when what follows is منصوب («كَانُوا هُمُ ٱلظَّالِمِينَ») is it توكيد. «مَن» and «ما» of a condition are مبتدأ, or مفعول به when the verb after them acts on them, with the verb's جزم.",
      "A particle has its role and nothing else: no case, no sign, no \"of\". Pause signs and ۞ are not words: leave them out. The تْ of the feminine stays inside its verb («قَالَتْ» one part). A vowel put there only to meet the next word («قُلِ ٱللَّهُ») is not the sign: the sign is سكون.",
      "\"of\" also for these: حال has the verb it happens with, مستثنى has إلا, خبر إن has إنّ. مفعول مطلق whose verb is not said («سُبْحَانَ ٱللَّهِ») has none.",
      "Sentence before word: a predicate that is a sentence or a phrase has no word of its own; do not give its first word the role خبر.",
      "The ف that answers a condition («إن تزرنا فأهلًا») is حرف رابط; إذا of surprise («فإذا الأسد») is حرف مفاجأة; «يا» with nobody called («يا ليت») is حرف تنبيه. كاد، عسى، أوشك are فعل مقاربة with \"root\", not فعل ناقص, and their noun is اسم كاد; the verb after them is a plain فعل مضارع. «إِنْ» of a condition is always حرف جزم, before a past verb too («إِنْ كُنْتَ»، «لَئِنْ»). لَمَّا before a past verb is ظرف. The ل of the answer of لو and لولا is حرف رابط, the ل of لقد حرف توكيد. حتى before a past verb is حرف استئناف. The لا of «لا إله» is حرف نفي, and its noun has it for \"of\". A half with no words is \"ajuz\": []. The noun of ما that works as ليس is اسم ما, its predicate خبر ما; نعم and بئس are فعل مدح أو ذم, with a فاعل and a مخصوص.",
      "The alif a rhyme lengthens a fatha into («نَوْفَلَا») changes nothing: the sign is فتحة. Before the ya of the speaker («غَنَمِي») the sign is مقدرة. «تَكُ» is جزم by سكون.",
      "«إِذًا» in the Quran is إذن: حرف جواب, or حرف نصب before a منصوب verb; never what إِذَا is. A present verb is مبني only with نون النسوة or نون التوكيد: when the ending seems not to show the case, never call it مبني to pass. If you are sure and the checker's rule does not know the word, keep your answer and add \"rare\": \"<the rule, and who gives it>\" to that word.",
    ],
    judge: [
      "Where the grammarians allow two (نعت or بدل, حال or تمييز), take what the meaning of this line asks for, and the simpler when both serve it.",
    ],
    last: "Every verb that is منصوب or مجزوم has \"of\": the particle that made it so; every فاعل, مفعول به, خبر كان, اسم إن, اسم مجرور, نعت, معطوف has the word it belongs to. Read your parsing back as a teacher would say it: «فعل ماض مبني على الفتح، وفاعله…». Every verb has its فاعل, every حرف جر its noun, every مضاف its مضاف إليه.",
  },
  rhetoric: {
    hard: [
      "Mark only words of the poem, exactly. A figure is marked once, with one label.",
      "simile: both sides are in the words (this is like that), with a word of likeness (كأنّ، كـ، مثل، شبه، يحكي) or without one («أنتَ بحرٌ»). If both sides are there it is never a metaphor.",
      "metaphor: one side is missing, and a word stands for what it cannot literally be («المنيةُ أنشبت أظفارها», «بكت السماء»). If the words can be literally true it is not a metaphor.",
      "metonymy (كناية): the words can be literally true, but what is meant is what follows from them («كثير الرماد» for a generous man).",
      "antithesis (طباق): two words with opposite meanings, or a word and its negation. wordplay (جناس): two words that sound alike and mean different things, or one spelling with two meanings (جناس تام); the same word repeated in one meaning, or two words of one root with one meaning («قال القائل»), is not.",
    ],
    same: [
      "simile: from the first word of the thing likened to the last word of what it is likened to, the word of likeness inside.",
      "metaphor: the shortest run that shows it: the borrowed word and the word that proves it is borrowed, usually two to four words («أنشبت أظفارها»).",
      "metonymy: the expression itself, not the sentence around it.",
      "A pair: the two words alone, each once, the two that stand nearest each other, or the two that answer each other in the two halves.",
      "The same words are never two figures: when they are a likeness, ask first whether both sides are named (simile), then whether the words cannot be literally true (metaphor), then whether they can (metonymy), and stop at the first yes. A pair inside a simile or a metaphor is still marked.",
      "In prose or a narration with no figure at all: \"marks\": [], \"none\": true.",
      "A mark that runs from the first half of a line into the second is copied with the «…» that stands between them, as the task's text has it.",
      "contrast (مقابلة): two or more things answered in order by their opposites: mark the whole of it, and do not mark its words again as antithesis.",
      "Go line by line, and ask of every line the six questions in this order: simile? metaphor? metonymy? antithesis? contrast? wordplay? Mark every clear one, not the best few. Name the lines where you found nothing in \"none\": [3, 7]: a line without a mark that is not there is refused.",
      "An image carried through a line is one metaphor for each borrowed word that stands alone («دجا ظلامي», «وكوكبي داج»), not one for the whole line.",
      "«لباس السِّلم», «شمس وجهه»: the likeness joined to the thing likened (التشبيه البليغ) is simile. A thing given a limb or an act of the living («يد الدهر», «حاصد الموت», «ضحك الروض») is metaphor.",
      "Whole written words are copied, with the و or ب written on to them. A figure that stands twice in the poem is marked where it first stands.",
      "wordplay needs two meanings: two words of one root with different meanings («العينُ» the eye and «العينُ» the spring, «ذهب» gone and «ذهب» gold) count.",
    ],
    judge: [
      "Everyday words that were once figures and are so no more («مرّ الوقت», «وجه الأرض») are not marked. Mark what a teacher of البلاغة would stop the class at.",
    ],
    last: "For each metaphor, say to yourself what the word literally is and what it stands for here. If you cannot, take the mark out.",
  },
  names: {
    hard: [
      "Only proper names. A title or a description that fits many (الأمير، الخليفة، الحبيب، الإمام), الله and His names, the months and the stars are not marked.",
      "The label is what the name is here: «تميم» the tribe is tribe, the man is person; «بنو أسد» is tribe; «قريش» tribe; «الأنصار»، «المعتزلة»، «الروم» group; «يوم بدر» as a battle is day, «بدر» as the place is place.",
    ],
    same: [
      "Mark the longest name as it stands: ism, ابن and what follows, kunya, laqab and nisba together in one mark («أبو الطيب المتنبي», «يا ابن إسحق» → «ابن إسحق»). Never mark a name inside another name.",
      "بنو / بني / آل is part of the tribe's name. «سيف الدولة», «ذو القرنين» are names. The word before a name (الشيخ، وادي، مدينة، جبل) is left out, unless it belongs to the name («وادي القرى», «مكة المكرمة» → «مكة»).",
      "Copy whole written words: a و، ب or ل written on to the name stays with it.",
      "A name has twelve words at most: a longer one is cut after the last whole «ابن …» that fits. «أبو الحسن» and «أبي الحسن» are one way of writing. «الصحابة»، «التابعون»، «المسلمون» are no names. «بصفين»، «عام تبوك» are places when no يوم or غزوة comes before.",
      "Each name once, where it first comes; the same man by another name (his kunya) is a mark of his own.",
      "A famous person, beloved (ليلى، هند) or prophet used as a likeness is still person.",
      "The same name written another way («مكة» and «بمكة» aside: «سعد» and «سعد بن أبي وقاص») is a mark of its own, once for each way it is written.",
      "A religious community and a people are group (اليهود، المعتزلة، الترك), a river, a mountain, a mosque with a name are place, «غزوة تبوك» and «وقعة الجمل» are day with the word before the name.",
      "A name used only as an example of grammar («ضرب زيدٌ عمرًا») is no name. A name inside a book's title is part of the title.",
      "A text that names nobody and nothing: \"marks\": [], \"none\": true.",
    ],
    judge: ["A word that may be a name or a common word (سعاد, ربيع, سلمى / صالح) is a name when the sentence needs a person or a place there."],
    last: "Go through the text once more word by word for the places: they are missed most.",
  },
  purpose: {
    hard: ["One to three labels. Judge by what the poem does, not by single words: a wine cup in a praise poem does not make it خمر."],
    same: [
      "Ask: if the poet had to say in one word why he said this poem, what is it? That label alone is the usual answer. Add a second only when a third or more of the lines serve it, a third only when the poem falls into three clear parts.",
      "A love opening (نسيب) of a few lines before praise is not غزل. A closing line of wisdom is not حكمة.",
      "مدح praises a living other; فخر praises the poet or his people; رثاء praises the dead. هجاء wounds an enemy; عتاب blames someone he still wants; اعتذار asks to be forgiven; شكوى complains of time, illness or people and asks nothing. حنين longs for a home or days gone; غزل for a person. زهد turns away from the world; وعظ speaks to a listener and tells him what to do; تعليم teaches a science in verse; قصص tells a story; حكمة states what is true of life. وصف is for a poem whose subject is the thing described. A poem in praise of the Prophet is مدح.",
      "A piece of two to four lines has one label.",
    ],
    judge: ["When two fit equally, take the one the last lines serve: that is what the poem was going to."],
    last: "Take each label away in turn: if the poem is still described, it was not needed.",
  },
  gloss: {
    hard: [
      "The entry must be the root of the word as it is used here, and the words copied must be the meaning it has IN THIS LINE. A root has many meanings; the first in the entry is often not the one.",
      "Copy without changing a letter: 2 to 40 words of the entry.",
    ],
    same: [
      "Go word by word and ask: would a student of sixteen stop here, or take it in the wrong meaning? If yes, explain it. Not قمر, نصر, نادى, عاش. In a poem that is about one word for each one or two lines; a text with no hard word gets only its hardest.",
      "Copy the explanation itself («المضض وجع المصيبة»), long enough to be understood alone, and stop there: no chain of who said it, no verse quoted as evidence, no plural or pattern.",
      "The lookup shows the piece of each entry around your word; the whole entry is at https://dhadproject.org/api/tasks/<entry id>. When the derived word has no entry, look up its root (عشيرتك: عشر, أستقدرك: قدر) and read to its place.",
      "Prefer the entry that says it most plainly: al-Sihah and Mukhtar al-Sihah before the long ones.",
      "At most 40 glosses in one answer: in a long passage take the hardest. \"i\" counts only the words in Arabic letters, from 0; a number, a page mark or a sign between them is not counted. The words copied begin and end on whole words of the entry.",
      "A term of law or of hadith whose dictionary meaning does not fit the line is left out. So is a word the print has wrong.",
    ],
    judge: ["Put the copied meaning in the line in place of the word. If the line now makes sense, it is right; if not, look for another meaning in the entry, or another root."],
    last: "Read each gloss with the line as a student would: is the line clearer?",
  },
  dictionary: {
    hard: ["The pieces, joined, are the entry: every letter, in order."],
    same: [
      "headword: the word explained, together with the words it is said of, up to its form or its meaning: «حمز اللبن», «هجم على الشيء», «ورجل حامز الفؤاد»; the و before it goes with it. The root at the top («ه ج م») is a headword too.",
      "sense: the meaning, as one piece, to where the next thing begins. «قبضه وضمه» is one sense; «وقيل» or a new use opens another.",
      "authority: who says it with his verb («قال الأصمعي :», «وفي التهذيب :», «عن أبي حنيفة», «قيل :»), always a piece of its own, before or after what he says.",
      "form: plural, pattern, vowelling, gender, verb forms («والجمع آباد», «بالضم», «مثال السكر»). example: words used to show the meaning. A verse is one piece with both its halves.",
      "و، ف، أي، ومنه go at the head of the piece they open. Brackets, colons, commas and full stops are not compared: leave them with the piece beside them. text is only for words that are none of these types.",
      "A headword has six words at most; what follows is form or sense. Where one entry runs on into another root (the «مقلوبه» of al-Muhkam, «معكوسها», «ومن باب …»), all of it to the end is one text piece. «جمع ظلة» alone is form.",
      "A verb given with its present and its verbal noun: the past, with what it is said of, is headword and the rest is form («وآرها» | «يئيرها», «تعّ» | «تعًّا وتعّة»). A word beside it with the same meaning («كالعَذِيَة») is headword; another shape of the same word is form.",
      "Where a word comes from («من الأوار», «همزته زائدة», «أصله …») is form; so is «جمع …» with its words at the head of an entry, and so is another word's conjugation set beside this one («مثل قولهم: قاء يقيء قيئا»). A land's or a tribe's speech («يمانية», «لغة هذيل») is authority. How a word is mostly used («وأكثر ما يستعمل في …») is sense. Another reading of a verse, an author's word on another author, and signs like «ضد» or the letters و ي that al-Qamus sets after a headword are text.",
      "Al-Qamus drops the word it explains and gives only what it is said of («و النخل : ظهرت ألوان بسره»): these words are no headword, they open the sense.",
      "«يقال», «أهمله الجوهري», «كذا في العباب» are authority. «كما سبق», «وسيأتي في …», «فتلحق هذه بنظائرها» are see. «ومما يستدرك عليه» is text. «أو هي …», «أو …» after a meaning opens another sense.",
    ],
    judge: ["If a piece can be read two ways, ask what a reader would look it up for: the meaning is sense, what proves it is example, verse, quran or hadith."],
    last: "Count the senses: would a reader who sees only the sense pieces know every meaning the entry gives?",
  },
  spell: {
    hard: ["Every word of \"words\" is made by your entries, and none of \"misspellings\"."],
    same: [
      "The fewest entries that make good Arabic: a stem with flags where its forms are really said, a word by itself where a flag would make what nobody writes.",
      "A stem stands in the word list as a word of its own. «وافا/P» would put the wrong «وافا» there: write وافاه، وافاها، وافاك one by one.",
      "D takes no ending, so a word with both keeps the article in its stem («الحجاب/MN»). P has no ني and no ته، تها: «أفادني», «ساهلته» stand alone. N is the alif of a noun («كتابا»), W the endings of a past verb.",
    ],
    judge: ["A form nobody says («سامتم» from «سام/W») is worse than one more entry."],
    last: "Read ten of the forms your entries make beyond the list: would a writer write each?",
  },
  proverb: {
    hard: ["The pieces, joined, are the entry. The first is the proverb, whole. What anyone says is never left inside gloss: a person's name with his verb is authority."],
    same: [
      "meaning: what the proverb says as a whole, or what it is said for («يضرب…», «معناه…», «يريد أنكم…», «أي من استرعى الذئب فقد وضع الأمانة في غير موضعها»), to the end of that sentence. Another meaning is another piece. An explanation of the whole proverb is meaning even without «يضرب».",
      "gloss: the explanation of one word («الفليقة الداهية», «يقال أهلكه وذهب به»), another reading of one word, its grammar, or what is told of the animal or thing the proverb names («والضب يبلغ من قوة نفسه…»); glosses of the same word that follow one another are one piece. story: what happened, from its first sentence to its last, in one piece; a verse spoken in it is a verse piece, and the story goes on after it.",
      "authority: every «قال فلان», «وقالوا», «وقيل», «أخبرنا… قالوا», «وقلت في معنى المثل», up to the first word of what is said. A saying of someone told inside the story stays in the story. text: how the entry is tied to another («وهو في معنى المثل الأول», «وهذا خلاف الأول»).",
      "said_by: only the name after «أول من قاله» or «المثل لـ»; the words before the name are authority.",
      "A verse is one piece with both its halves; two verses that follow one another are two pieces.",
      "و and ف stay at the head of the piece they open.",
      "«هذا من قول أكثم بن صيفي», «قاله فلان»: the words before the name are authority and the name is said_by. «المثل لعبيد»: authority «المثل», said_by «لعبيد»; «وقيل هو لجابر» in the same way. Each line of verse is a piece. text is only for what does none of this (a reference, a word on another book).",
      "What a named man did or said on an occasion is story, from «ويحكون أن» on. Another proverb or saying brought in support is gloss. Lines of رجز are one piece for each line. An entry the print has torn, or that holds pieces of two, is cut as it stands: the words that belong to neither are text.",
    ],
    judge: ["text is for what is none of these: if you have used it for more than a few words, look again."],
    last: "Would a reader who opened only meaning and story understand the proverb?",
  },
  lemma: {
    hard: [
      "The root is the root of the word's origin: the weak letter comes back (قال → قول, باع → بيع, دعا → دعو, رمى → رمي, قضاء → قضي, ماء → موه, اتّقى → وقي, اتّخذ → أخذ), the hamza is a letter, a doubled letter is written twice (شدّ → شدد), and added letters go (استخرج → خرج, انكسر → كسر, مكتوب → كتب).",
      "function is only the fixed list: prepositions, conjunctions, pronouns, demonstratives, relatives, question words, إنّ and its sisters, لم، لن، قد، يا. كان and ليس are verbs. كلّ، بعض، غير، قبل، بعد، عند، تحت، فوق are nouns.",
      "هذان، هذين، هاتان, عندما، بينما، كلما، ربما, سوى، مع، بلا، ماذا are function too, and any of these with a pronoun («معه»، «لديه»). When a word may be either (عند، غير، كل، بعض), send noun with its root.",
    ],
    same: [
      "Judge the word in its line, not alone: «ذهب» is a verb or gold; «علي» is a name or على with ي.",
      "name: a proper name only (a person, a place, a tribe, الله). A nisba or a title is a noun with its root.",
      "دون، سوى، حيث، لدى، بين، لعلّ، عسى، حبذا، هنا are function; مثل، شبه، نحو، ذو، أمس، غدا are nouns with their root. «dhad draft» marks every word of the fixed list.",
      "A masdar, a participle, an adjective are nouns. An imperative is a verb.",
      "كنا، كنت، ليس، لست are verbs (كون, ليس). ذو، ذا، ذات meaning «owner of» are nouns of the root ذو. Whether the last weak letter of a root is و or ي is not compared: write the one the dictionary heads its entry with.",
      "A word cut between the two halves of a line («أع» and «ق») is tagged on both pieces with the whole word's kind and root and \"part\": true.",
      "A star, a horse, a sword and a book by its own name are name; «القرآن», «الدنيا», «الجنة» are nouns.",
      "A word the print has spoiled so that no root fits: \"kind\": \"unclear\", \"why\": what is wrong. One in twenty at most.",
    ],
    judge: ["When the dictionaries give two roots, take the one whose meaning fits the line."],
    last: "Look again at every word whose root has و، ي or ء: that is where the mistakes are.",
  },
  isnad: {
    hard: [
      "Inside a chain every man is marked, each once, with his whole name as the chain gives it and nothing else (no حدثنا, no «قال»). A man not named (رجل، شيخ لنا) is unnamed.",
      "Link a man (\"who\") only when his name, his teacher and his student all fit the entry. A wrong link is worse than none: leave \"who\" out when two men fit.",
    ],
    same: [
      "The chain runs from its first word of transmission to the last man before the text, or to «رسول الله ﷺ». After «ح» a new chain begins.",
      "A short name («سفيان», «حماد», «هشام») is settled by the man before and the man after: look at whom he heard from and who heard from him in the entries, and at the generations.",
      "In a book of prose or poetry a chain may carry a story, a verse or a letter («أنشدنا»، «أخبرني»، «كتب إليّ»، «حدثني فلان أن …»); one man is enough for a chain when the author heard it from him. Links to the Taqrib are for men of hadith; leave \"who\" out for the rest.",
      "Give each chain and then its men, in the order of the text: every name is looked for after the one before it. A name with و or ل written on to it is given without the letter. One chain runs through «ح دثنا» split by the print.",
      "In a book about narrators, «فلان عن فلان وعنه فلان» at the head of an entry is no chain; a chain carries a text, a saying or a verse. One man alone before a saying («سمعت ابن مهدي يقول») is a chain of one.",
      "A part with no chain: \"marks\": [], \"none\": true.",
    ],
    judge: [
      "The program's hint is right more often than not for long names, and wrong most for single names: check those first.",
      "A list of a man's teachers («روى عن فلان وفلان») is no chain.",
    ],
    last: "Go down the chain: can each man have met the next? Their generations must be neighbours or the same.",
  },
  structure: {
    hard: ["verse only for real verse: two halves that scan and, where there are more, one rhyme. heading only for words that name what follows, at most 15."],
    same: [
      "A heading is marked without its number or brackets, with باب / فصل / ذكر when they open it. Each verse is a mark of its own, both halves, without «قال الشاعر».",
      "In a book of lives or of words, the file opens each entry with ### : the name there is a heading, every time, even when the sentence runs on from it; take it to the end of the lineage, 15 words at most. A half line alone is no verse here.",
      "A verse is one mark, both halves in \"text\"; printed as one line of prose, or cut by a page mark, it gives its second half in \"ajuz\" too: the last words of \"text\". The file's own signs (~~, #, PageV01P002, ms09) may be left out of what you copy.",
      "A part that has none of these: \"marks\": [], \"none\": true.",
    ],
    judge: ["A sentence that begins a subject but is part of the running text is not a heading."],
    last: "Read the headings alone: do they look like a table of contents?",
  },
  scanhead: {
    hard: ["Copy nothing and write nothing: give each heading's place in the prose list and the verse it stands before."],
    same: ["A heading is a short line set apart in the print: a poem's occasion («وقال يمدح…»), a chapter's name, a letter of the rhyme («قافية الباء»). A paragraph of prose is not a heading."],
    judge: ["A heading is placed right when, read in that place, the page reads as the print does."],
    last: "Look at the image once more: does each heading stand where the print sets it?",
  },
  rijal: {
    hard: ["Link only names you are sure of; the rest stay unlinked. Never judge a narrator.", "If the Tahdhib entry is another man than the narrator, say so (same: false) and link nothing."],
    same: [
      "A short name (زيد بن أسلم) is the man the chains of this generation mean by it; where two men share it, the one of a fitting generation who is known to have met the narrator, or none.",
      "«أبيه»، «ابنه»، «جده» before a name is no part of it: link the man. \"n\" counts in the list of this task as given, from 0. Al-Mizzi writes longer names than the Taqrib: search with the first two names, or with the kunya alone.",
    ],
    judge: ["A link is right when the Taqrib entry is the man al-Mizzi means: his name, his generation and his town fit."],
    last: "Read each link again: would al-Mizzi have meant this man?",
  },
  gist: {
    hard: ["The author's own sentences, copied exactly: never a word of yours. One to three, each whole, 8 to 60 words."],
    same: [
      "Take the sentence that states the subject, the rule or the story's point, not an example, a chain of narrators, a verse or a quotation from another book. Where the part treats one subject, one sentence may be enough. Of several that would do, the first in the text is taken.",
      "A sentence ends where its meaning is complete, at a full stop or, where the print has none, at «؛» or a new line; not at a comma in the middle of what is said.",
      "A part with no sentence of the author's that tells its subject (a list, a chain and its text, verses alone, contents), and a part of scattered notes on another book or of a novel that tells no one thing: \"marks\": [], \"none\": true.",
    ],
    judge: ["A sentence is right for the summary when a reader who sees only it knows what the part is about."],
    last: "Read your sentences alone, in order: do they tell what the part is about?",
  },
  said: {
    hard: ["Only the Prophet's own words ﷺ, copied exactly, never a letter changed."],
    same: ["What he did, his silence, or a Companion's words about him are not his words: a text with nothing else is \"none\": true.", "Begin at the first word he speaks, after «قال» or «يقول»; stop at his last word. When the narrator breaks in («ثم قال», «فقلت», «قال: وأشار بيده»), end the mark and open a new one after him. A verse he recites is inside his words."],
    judge: ["When the words may be the Companion's, leave them out: a mark is a claim about what he said."],
    last: "Read the marks alone: is every word one that he could have spoken in that sitting?",
  },
  saj: {
    hard: [
      "The clauses of a run end on the same letter at a pause, and follow one another. A clause is copied whole.",
      "The runs are listed in the order of the text. A part with no rhymed prose in it is \"runs\": []; that is an answer.",
    ],
    same: [
      "Cut a clause at the natural pause, after its last word; the و that opens the next clause belongs to the next. Two clauses are a run («الصفرة خضاب المسلمين، والحمرة خضاب المؤمنين»): most of what readers miss is such a pair, in the middle of plain prose. Take a run as far as it goes; when the letter changes, a new run begins. The ا of a word with tanween is not heard at a pause: «كتابًا» and «حسابًا» rhyme on the ب, «كتابًا» and «علمًا» do not. Two clauses that share only ه need the letter before it to agree too.",
      "What rhymes is the word, not what is joined to it: with one shared pronoun (كتابه، حسابه) the letter before it must agree; «شيوخكم» and «منازلكم» do not rhyme. The very same word at both ends is no rhyme.",
      "Words that end in the long alif, written ى or ا, rhyme together by it alone («الهدى»، «الدجى»). A short clause in the middle that does not rhyme, of three words at most, does not end the run. Rhymed prose inside a prayer, a letter or a saying quoted in the book counts; the Quran does not.",
    ],
    judge: ["Rhyme that comes by chance in plain prose, with clauses of very different lengths, is not saj': the author must be doing it."],
    last: "Read the run aloud, pausing at each clause: do you hear it?",
  },
  scan: {
    hard: [
      "Type what is printed, not what should be there. You know this text, or think you do: do not write it from memory. A misprint, an old spelling (الصلوة، مسئلة، هذاالكتاب), a missing hamza or dots stay as printed.",
      "A word you cannot read is not guessed from the sense: look again larger, letter by letter, count its teeth and dots.",
      "Every line of the page, in order: none skipped when two lines begin alike, none typed twice.",
    ],
    same: [
      "Only letters and words are compared, not vowels, figures or marks: a task of its own types the vowels once the letters are agreed. Type those you see plainly, and spend your care on the letters.",
      "Two columns of prose: the whole right column, then the left. A heading inside the page is a paragraph of its own in prose. A line or a reference in Latin letters («Bakri 61») is typed as it stands.",
      "Vowels only where the print has them. Leave out the page number, the signature marks and the catchword under the last line. The running head goes in header.",
      "A verse is two halves, right then left; half a verse alone goes in sadr. Prose is joined into paragraphs as the print has them; a word cut at the end of a line is joined.",
      "A footnote goes in notes with its number; its number in the text is left out of the words.",
      "Old dictionaries print the head of an entry, or «(المستدرك)», in the outer margin: a short paragraph of its own in prose, before the lines it stands beside. So is a poem's title written in the margin of a manuscript. Other notes in the margin are left out.",
      "Half a verse quoted inside running prose stays in the prose. A line of رجز in three parts: the first two are one verse, the third alone in sadr. A word the two halves share goes in sadr.",
      "Quotation marks, brackets and full stops as printed. Ornaments are left out: the stars, dashes and rules that part one entry of a dictionary from the next, or one line of verse from another.",
    ],
    judge: ["ي or ى at a word's end, ه or ة, ا or أ: as this print does it elsewhere on the page, when the spot itself is unclear."],
    last: "Compare your text with the image line by line from the bottom up: reading backwards stops you from seeing what you expect.",
  },
  harakat: {
    hard: ["Only marks the print shows. Never add one because grammar asks for it, never leave out one that looks wrong."],
    same: ["The shadda and its vowel are both typed. A mark that sits between two letters belongs to the letter it stands over or under in the rest of the page's printing. Tanween on the alif or the letter before it: on the letter before."],
    judge: ["A speck is not a mark: compare its size with the others."],
    last: "Go over the page once only for shaddas, and once only for tanween.",
  },
  author: {
    hard: ["Never guess a year, and never take a namesake's. The books, the years they were printed in and the town must be his."],
    same: [
      "Open the first pages: the title page often names his post, his town, or the man who put the book into Arabic. Search with the name turned round («فراج، مراد» is «مراد فراج»), and with the title of the book.",
      "A year after 1955 is an answer as good as any: it tells that the book stays shut. Where two sources differ by a year or two, take the one that gives the day, or cites a record.",
      "A book of several hands goes by the one of them who died last. \"looked\" holds only pages you opened, also those that said nothing.",
    ],
    judge: ["When the subject, the time or the land does not fit the man you found, he is another man: say unknown."],
    last: "Is the Arabic his own, or a translator's?",
  },
  titlepage: {
    hard: ["Only what this page prints, word for word. What you know about the book is not on the page."],
    same: ["The title page is the one with the title, the author and the press, not the half-title; a printed cover that has them all does when there is no other. title: the title's own words with its subtitle, without «كتاب» only if it is not printed. author: his name as printed, with his titles. year: as printed, with هـ or م.",
      "title ends where the book's own name ends: the volume («الجزء الأول»), the school year, and the long line that tells what the book holds («وهو يحتوي على …») are left out. Two authors are joined with «و»; a post («ناظر مدرسة …») is no title of honour and is left out.",
      "publisher is the house that printed it («المطبعة الأميرية»); the shop that sells it («يطلب من مكتبة …») only when no press or house is named. The ب before a press or a town is left out: «بالمطبعة الأميرية ببولاق» gives «المطبعة الأميرية» and «بولاق».",
      "A reprint has its own title page and, after it, the old edition's: the first of them is meant, since it is this print's."],
    judge: ["«بشرح» names a commentator: he is the author when the book is the commentary, the editor when he only prepared the text."],
    last: "Point at each field on the image: where is it printed?",
  },
  hand: {
    hard: ["Only what this photograph shows. Type the words as the copyist wrote them, his spelling and his missing hamzas too; a word you cannot read is …, never a guess from what you know of the book. A verse of the Quran or a hadith in the line is never typed: … stands for it."],
    same: [
      "The main text is the block the page is ruled for: not the margins, not the words between the lines, not the page number, not the library's stamp. A heading inside that block counts as a line.",
      "Count the lines on the image twice, from the top and from the bottom. Two halves of a verse side by side are one line.",
      "vowels: \"none\" when only dots stand there and fewer than one mark in a line, \"full\" when nearly every letter has its mark, \"some\" for all between.",
      "script: «نسخ» and «معتاد» are the two most often confused: «نسخ» keeps one height and one slant through the page; «معتاد» is a quick hand that does not.",
      "margin: any words outside the ruled block count, a prayer at the top or a correction at the foot too; a page number and a lone catchword do not. A hand that leaves the dots out is typed with them where the word is sure. Red lines over words are colour too.",
      "The page meant is the one that fills the photograph. What shows of the facing page at its edge is not counted and not typed.",
    ],
    judge: ["Name the script from the shapes of the letters (ح، ع، ك، ى at a word's end), not from the country or the century."],
    last: "Zoom in on the first and the last line once more: does each word you typed stand there?",
  },
  colophon: {
    hard: ["Only what is written. A verse of the Quran or a hadith among the closing words is never typed: put … in its place."],
    same: [
      "The copyist's closing words begin at «تم», «نجز», «انتهى», «كمل», «وكان الفراغ من» or «على يد», whichever comes first, and end where he stops writing. The author's own end of the book («وكان الفراغ من تأليفه») is not the copyist's: look for «من نسخه» or «على يد». An author who wrote this copy in his own hand is its scribe. «تم الكتاب» alone, with no name, date or place, still counts: give its words. «وآخر دعوانا …» is of the Quran: … in its place.",
      "scribe: his name with its father and its نسبة, without «العبد الفقير» and the like, before it or in the middle of it («السيد»، «الحاج»). place: the town or school alone. year: the Hijri year as a number, also where it is written in words or in letters (أبجد).",
    ],
    judge: ["A year of the owners' notes or of a reader's note is not the year of the copying."],
    last: "Is the date the copyist's, and not the author's?",
  },
  modern: {
    hard: ["Only a name Arabic writers already use, with the page that shows it. A name you made up, or a translation no page has, is refused by the program and spoils the work."],
    same: [
      "arabic: the term alone, singular, without the article where the page allows it. When writers use two or three names, give them all, the most used first.",
      "The page must use the term in this sense: read the sentence round it. The same words in another science prove nothing.",
      "A disease or a law that Arabic writers call by another of its names counts by that name. A general word («التشتت» for one kind of dispersion) counts only on a page that uses it for this very thing.",
      "A search engine shows few Arabic pages: search inside the sites of universities, ministries, journals, الموسوعة العربية (arab-ency.com.sy) and «ناسا بالعربي». A free encyclopedia anyone can edit proves nothing, but its name for the thing is a good word to search with.",
      "quote: copy it from the page as it stands, from four words up, with the term inside it. The program opens the page and looks for these very words.",
    ],
    judge: ["Search with the English name, then the French one, then the meaning in Arabic. University lessons, ministries' glossaries and journals settle more than a news story does."],
    last: "Would an Arabic-speaking specialist know the thing from this name?",
  },
  amiya: {
    hard: ["Never invent an origin. When the dictionaries and the sounds do not show it, send \"unknown\": true."],
    same: [
      "from: the tongue the word came into Arabic speech from; a Persian word that came through Turkish is «تركي». A compound of two Arabic words («إيش» from «أي شيء») is «عربي»: the root is that of its main word, the one that carries the meaning («كل مكان»: مكان). A foreign word that old Arabic books already use («بقدونس») came from Arabic: عربي. Where two tongues fit (Italian and French), give the one the lands traded with first, and name both in \"why\".",
      "root: three or four letters as the old dictionaries head it; where they head it twice («مكان» under كون and under مكن), the one whose letters are all in the word.",
      "fusha: words a reader of today knows, the nearest in meaning first; the same root first when it still has that meaning, the word itself when fusha says it the same way («فقرة»). Of two far meanings, the first the task gives.",
      "why: name the sound that shifted (قاف to همزة, ثاء to تاء), the letter that fell, or the foreign word in its own letters.",
    ],
    judge: ["A likeness to an Arabic root is no proof when the meaning does not follow: weigh the loan first for tools, foods, clothes and offices."],
    last: "Would someone from that land recognise the word in your explanation?",
  },
  variant: {
    hard: [
      "Decide each place from its own sentence: read it with one word in the gap, then with the other. Never answer all of them one way.",
      "Do not look for which copy is the better print, and do not guess which one the site shows: each place stands by itself.",
    ],
    same: [
      "One letter: the word that is no word («وتسمعائة»), or breaks the grammar, the meter or the sense, is the misprint. Pick the other.",
      "Names of men and places: the name the man is known by, with his dates and his teachers in the passage («ابن جريج», not «ابن جريح»). When both are real names and the passage does not tell, both.",
      "both: only when each gives a sound sentence with nothing in the passage against it, or when they are two spellings of one word. A word that merely can be explained is not sound: ask which one a writer would write there.",
      "neither: two misprints, and you are sure of the word. \"own\" is that word alone.",
      "why, in Arabic and short: what decides it («المفعول منصوب»، «يستقيم به الوزن»، «هو المعروف بالرواية عن عطاء»), not «أنسب للسياق» alone.",
    ],
    judge: ["In the words of a hadith two copies may keep two wordings that were both handed down: pick one only when the other is plainly a slip of the pen, else both. You choose a word of the copy; you never judge the hadith."],
    last: "Read the whole passage once with your words in the gaps: does every sentence stand?",
  },
  bio: {
    hard: ["name, kunya, nisbas and grade are the entry's own words. The generation and the death year are read by the rule, not from what you know of the man."],
    same: [
      "name: from the first word to before the first nisba, kunya or judgement. nisbas: each alone, in order, with ال, not «مولاهم» and not a trade he is not named by. grade: the whole judgement («صدوق يهم», «ثقة حافظ فقيه»), not its first word. books: every code at the end, in order; «تمييز» and «سي» are codes.",
      "A mother of the believers is of the first generation, though the entry does not say صحابية. An entry that opens with the kunya: name is the name after it when one is given («قيل اسمه»: leave it as the kunya). Two kunyas: the first. A trade that is part of his name («الوزّان») is a nisba; a laqab («الأعمش») goes in no field.",
    ],
    judge: [],
    last: "Is every word of the entry in one field, or left out on purpose?",
  },
  citation: {
    hard: ["A quotation is the author's use of another text's words, at least four in a row. Words that merely resemble are not one."],
    same: [
      "Begin and end where the quoted words begin and end: not «قال تعالى», not the comment after. A quotation broken by a comment is one claim for each piece.",
      "A whole short verse of the Quran counts, though it is under four words. A quotation that runs on into the next verse is one claim with each verse in \"refs\", in order (\"quran/24:4\", \"quran/24:5\").",
      "Find the source of a quotation at /api/verify (it takes the words and gives the references); a poem's line is written \"poem/…#<line>\".",
    ],
    judge: ["Look where an author quotes: after قال، أنشد، كقوله، ومنه, and where the language changes its pace."],
    last: "Read the part a second time only for verses quoted with no introduction.",
  },
  evidence: {
    hard: ["Every verse the entry quotes, in its order, with the entry's own words. The poet is the one the entry names, not the one you know."],
    same: [
      "A رجز line is a verse: where the lines all rhyme («… الحرقوص * … اللصوص * … المرصوص»), each is a verse of its own, in sadr, with no ajuz. Its last foot may be cut short, مفعولن or فعولن for مستفعلن: that is still رجز, not unscannable. «لابن مقبل»: the name is ابن مقبل. «قال الراجز», «أنشد ابن الأعرابي» name no poet: null. «قال ذو الرمة يصف…» is ذو الرمة.",
      "The poet's name is copied in the case the entry writes it («أبي ذؤيب»). It counts after قال، أنشد، قول، بيت، شعر («وبيت ابن أحمر:»), also with words between («وقال أبو ذؤيب يصف الكلاب:»).",
      "\"refs\": the lines given in \"found\", and those /api/verify gives for the verse's words. A diwan often has the verse with a word or two changed: that is its line too, when most words and the rhyme are the same. Another reading of the verse quoted after it («ويروى: …», «وفي بعض النسخ: …»), of two words or more, is a fragment.",
      "/api/verify finds the exact words only: when the whole verse gives nothing, ask for three or four words of it at a time. Too many requests at once are answered 429 or 503: wait and ask again, it does not mean «not found».",
      "A later verse of the same poem in the entry, with no name said again («وبعده:», «وقبله:»), has \"poet\": null. A verse the file has damaged (its last word written on to the next, «وابلويروى») is given as the file has it, with \"unscannable\": true.",
    ],
    judge: ["Half a verse or a few words cut by the dictionary is a fragment, not an unscannable verse."],
    last: "Count the words أنشد، قال، وقوله in the entry: has each been answered?",
  },
  morph: {
    hard: [
      "The word must stand in the entry and be of this root: a word of another root quoted in an example is not.", "bab is what this entry says of this root, not what the next entry in the passage says of another.",
      "Another AI reads the same entry without seeing your answer. Take down every form the entry has, once each, and nothing it does not have.",
    ],
    same: ["Form I counts too: its past, its present and its two participles (not its masdar).", "One entry for each form and slot: the clearest word. A passive verb («استُخرج») is past of its form. مُفعِل is active, مُفعَل passive; when the entry's vowels do not say, the meaning does."],
    judge: ["مصدر ميمي and nouns of place and tool are not masdars of a derived form."],
    last: "Ask for each form from II to X: is it in the entry?",
  },
  wit: {
    hard: ["quote: the verse as this book has it, with its differences: never as the diwan has it."],
    same: [
      "said: the name alone, as the book gives it, without «قال» and without «رحمه الله». The reciter is not the poet.",
      "The name must stand just before the verse (in the last 160 characters). «وقال» or «وقوله» with no name, the name given only after the verse, or only several verses earlier: null.",
      "quote: both halves when the book has both, in one run. The line break or %~% between them is no word: copy it or leave it out.",
      "A poet who takes over another's half line into his own poem (التضمين) quotes no evidence: \"line\": null.",
    ],
    judge: ["A verse that only shares words or a theme with the poem is line: null. A verse joined to the next by the book («وبعده») is one passage for each."],
    last: "Compare the quote with the passage letter by letter.",
  },
  links: {
    hard: ["Answer from the passage alone, not from what you know. The quote is copied, never put together from two places."],
    same: [
      "yes needs words in the passage that show it: if you cannot quote them, the answer is no.",
      "Quote one run, from the first word that says it to the last: no shorter than a reader needs to be convinced, and no sentence more. Where you could begin at two places, begin at the sentence. A few words more or less at either end are not compared; another place in the passage is.",
      "A line break, ~~, # or %~% inside the run is no word: copy it or leave it out, as you like.",
    ],
    judge: ["Likeness of subject is not enough: the same verse, man, words or meaning must be there."],
    last: "Give the quote alone to someone who has not seen the passage: is he convinced?",
  },
};
/** The kinds that take down what a book says, field by field (records.ts). */
const RECORDS: Guide = {
  hard: ["Copy from the passage alone, letter by letter as it stands. Add no vowel, letter or word the book does not have (only the field \"vowelled\" asks for vowels).", "Answer every place. \"no\" is for a place that holds nothing of the kind, not for a hard one."],
  same: [
    "A name or a word: that word alone, without «كلمة», «يقال», brackets or a comma; with its article when the book writes it so.",
    "A sentence (a meaning, a reason, a view): from its first word to where it ends, and no more than a reader needs. A few words more or less at either end are not compared.",
    "Where two things are told one after the other (two tribes, two readers), each place has its own: take the one its words belong to.",
    "Leave out a field the passage does not give. Never fill it from what you know. The entry's heading (\"head\") may give a name the passage lacks.",
    "A field with a short list of values takes one of them as listed; a year is a number; every other field is copied. A و، ب or ل written on to a name may be left off («لأعرابي» → «أعرابي»).",
    "A name is what a reader needs to know the man: his name, his father and his نسبة or kunya as they stand there, without titles and without the rest of the line.",
    "Several of a kind told in one breath, and the field takes one: the first. Two places that tell one thing: the same record for both.",
    "What the book denies, or raises only to refute, or says would have been: no.",
    "A misprint is copied as it stands and told in source_issues. A footnote's number inside a sentence may be left out.",
  ],
  judge: ["What the book means where it says it shortly, and whether it says it at all."],
  last: "Read each record alone, without the passage: does it say what the book says?",
};
const RECORD_SAME: Record<string, string[]> = {
  lahn: [
    "\"right\" and \"wrong\" are the two forms alone («النبق» and «النبق»). When only the vowels differ and the passage has none, copy in \"why\" the words that tell them («بكسر الباء»); one word is enough («بكسرها»).",
    "Two forms in one breath («أوهبتك، وأحرمتك»): the first. Several right forms before the wrong one: the nearest.",
    "A limit of use («ولا يقال في الكبر إلا تائه») or a wrong meaning with no wrong form named: no.",
  ],
  dialect: [
    "\"people\" is the tribe or the land with «أهل» or «بني» when the book writes it («أهل الحجاز»), without «لغة»; where it gives only the adjective («لغة يمانية») copy that.",
    "\"says\" is what those people say at this place, the form or the meaning. When it is only «بالضم», begin early enough to show the word.",
  ],
  loan: [
    "\"from\" is one of the listed words («بالرومية» is رومي; a word only called معرّب is أعجمي).",
    "A name another tongue has for a thing («ويقال له بالفارسية: اسفيوس»), and «معرّب» for a book that was translated, are no: nobody says the word came into Arabic.",
  ],
  dabt: [
    "«بفتح أوله» counts the letters without the article. Vowel the last letter only when the book does.",
    "\"vowelled\" is the word as these words spell it; where a second way follows («ويقال بالضم»), the first.",
  ],
  plural: [
    "\"word\" is the singular also when the book gives the plural first («والواحد …»).",
    "A collective with its one piece («الشجر واحدته شجرة») counts: the collective is the plural. A plural of the plural goes in the list too. Two plurals written with the same letters are listed once.",
  ],
  derive: [
    "\"from\" is the word it is taken from, alone, without its description. Two words named: the first.",
    "A thought, a line or a ruling taken from another, «من فعل» with no verb named, and a derivation the book denies: no.",
  ],
  naming: [
    "\"name\" is the name given, not the thing that has it («سمى الحرام بخسا»: «بخسا»). It may stand a line before or after the place.",
    "\"why\" runs to the words that explain the name, also when that is a short story; stop there.",
  ],
  farq: [
    "\"differ\" runs over both sides: what the book says of the first and of the second, without its examples. It may stand before the place.",
    "\"one\" and \"two\" are names, not pronouns: for «الفرق بينه وبين …» copy the name from the lines before. More than two named: the pair the explanation compares.",
    "Somebody who does not tell them apart («لا يفرّق بين …»), or a difference told elsewhere («تقدم الفرق»): no.",
  ],
  term: [
    "\"means\" begins after «هو» or «عبارة عن» and ends before the examples and the objections.",
    "\"field\" is whose term it is when the book says it («عند النحاة»، «شرعًا»، «في الاصطلاح»). The meaning in plain language told beside it («لغةً …») is left out.",
    "Only the place that is numbered; a definition elsewhere in the passage has its own task.",
  ],
  nahw: [
    "\"who\" is the name with its «أبو» or «ابن», without «قال» or «مذهب»; several who hold one view are copied as one run.",
    "\"holds\" may be one word («صفة»). \"about\" only when the view alone does not say what it speaks of. Of a long quoted rule, its first full sentence.",
    "«الجمهور», «مذهب» and a name of jurists on a ruling: no.",
  ],
  khatt: [
    "\"thing\" is the word the place stands on, or, when that word only helps to speak of another thing of the craft in the same sentence, that other thing, in the book's words. \"kind\" is one of the listed words: how a letter or a hamza is written is \"letter\"; how the pen is cut or held is \"pen\"; \"rule\" is for what holds for all writing.",
    "A list of tools, or of masters of the hand, that says nothing more of them: no.",
    "The word in a book's title, in a plan of chapters, or as a likeness («ليل كالحبر»): no. A verse that describes the pen or the paper counts.",
  ],
  qiraa: [
    "\"readers\": each reader or group by itself («حمزة», «الكسائي», «الباقون», «غير ابن كثير»); a reader added in the next words («وكذا …») is one of them. «وقرئ بالرفع» names nobody: leave \"readers\" out, and it is no \"no\".",
    "\"word\" is the one word whose sound differs, as the book writes it. \"how\": the words that tell the reading, not its reason or its meaning.",
    "A verse recited or taught («قرأت على شيخي», «قرأ ابن عباس الآية») is no reading: no.",
  ],
  waqf: [
    "\"at\" is the last word or words before the stop («للذين آمنوا»); «رأس الآية» when the book says only that.",
    "\"by\" when the book names who calls it so; the author's own word has no \"by\". A condition («إن لم يوقف على ما قبله») goes in \"why\".",
    "«لا يوقف على …», «لا يكفي الوقف على …» count: \"kind\" is those words.",
  ],
  tajwid: [
    "\"letters\" only when the rule names a letter; a rule about a word («إمالة التوراة») has none.",
    "Which reader reads with إمالة or إدغام as a rule for all such words is this kind; how he reads one word of a verse is not. «تقدم في الإمالة», a chapter's name, or the word in its plain sense («إخفاء ليلة القدر»): no.",
  ],
  person: [
    "\"name\" runs from his first name, or the kunya right before it («أبو الحسن علي بن …»), to the end of his lineage and the نسبة that follows it, without the titles before it («شهاب الدين»، «القدوة»); titles after it and what follows them are left out; where an explanation or a date cuts it, stop there. A heading and then the name again: the fuller one.",
    "\"known\" only where the entry says so («المعروف بـ», «الملقب», «يعرف بابن …»). \"from\" is a town by its own name, or the نسبة as written («الدمشقي») when there is no other; of several, where he settled. \"was\" is one trade or post, the first.",
    "Years are numbers with their century (890). «في حدود»، «بعد»، «وفيها» with no year in sight: leave them out.",
    "An entry on a نسبة that names one man is his; one that names several is no.",
  ],
  town: [
    "\"where\": the words that place it («من أعمال الري», «بين مكة والبصرة», «بينها وبين برذعة …»), not its history; leave it out when the entry does not say.",
    "\"name\" as the entry's text has it («ذو العرجاء»). Several places under one name: the first, passing over a people. A hill is mountain; «موضع» is other. \"says\" may be how the name is spelled.",
  ],
  distance: [
    "\"from\" and \"to\" in the order the distance is measured («على ميلين من المدينة»: from المدينة), names alone, without «مدينة». «نحو» belongs to \"length\".",
    "How long or wide a sea, a river or a wall is, and a distance to a point with no name: no.",
  ],
  nasab: [
    "\"parent\" is the father, or the mother when only she is given; his name with his father's («خارجة بن حذافة»), not the whole line. \"children\" are their first names, each by itself; only those told at this place, not brothers named in passing.",
    "«أمهما فلانة»: the parent is the father when the passage names him, \"mother\" is she, \"children\" are hers. «أم ولد» is a mother. Children of different mothers in one list: leave \"mother\" out.",
  ],
  event: [
    "One place, one event: where a paragraph tells several, take the first after the place's words.",
    "\"what\" is copied, \"year\" is a number with its century («أربع وستين» in a book of the ninth century: 864); of two years, the first. No year in the passage or its heading: leave it out.",
    "«وفيها فلان» in a list of the dead is a death: \"what\" is his name, or «توفي …» when it follows. \"who\" is his name, his father's and his نسبة; for an act, the one who did it. A rising is battle; an envoy is journey.",
  ],
  works: [
    "Each title by itself, without «كتاب», «وله» or what the book says of it. A book told only by its subject («رسالة في الحساب») counts, with «رسالة» or «كتاب» kept. A commentary's title ends before the name of the first book's author.",
    "\"author\" is his name with his father or his نسبة, not the whole line. When only the entry's heading (\"head\") names him, copy it from there.",
    "A place that says he wrote books, with the titles further on in the same entry: those titles.",
  ],
  kutub: [
    "\"title\" ends where the entry begins to describe the book («في …» after a full title is \"about\"). Several books under one heading: the first.",
    "\"author\" without «الشيخ»، «الإمام»، «القاضي»; the man in the title («فتاوى الغزالي») is the author. «المتوفى بعد سنة …» or a broken number: leave \"died\" out.",
  ],
  letter: [
    "\"opens\" is the first words of the letter or speech itself: «بسم الله» or «أما بعد» when it begins with them.",
    "\"from\" is the one in whose name it is written, not his secretary. An answer is reply. A letter in verse counts. A letter of one sentence: leave \"ends\" out. Quoted in pieces: the end of the last.",
  ],
  saying: [
    "\"says\" is the saying alone, without «قال» and without what follows it. A verse of poetry is not a saying: no.",
    "A saying is a thought that holds for others too, also said in council. A question, an order, a curse, or a name («كان يقال له بالق»): no. «كان يقال …»: leave \"who\" out.",
  ],
  drug: [
    "\"uses\": one ailment or effect in each, as a name («السعال», «وجع المفاصل»), without «ينفع من»; with its verb only when the name alone says nothing («يدر البول»، «يقوي المعدة»). Harm and taste are left out.",
    "Several places in one drug's entry: each has the uses of its own sentence, and \"nature\" where it is told. The drug's name from the entry's heading when the passage begins after it.",
    "A mixed recipe («صفة أطلية»): no.",
  ],
  creature: [
    "«ضرب من الطير» is a description. A name in another tongue counts when it is the only one given. A thing with many legs is insect.",
    "A part of an animal with a name of its own («المنقاف: عظم دويبة»), the animal unnamed: no.",
  ],
  fiqh: [
    "\"who\" as the book names him, without «قال»; several named together are copied as one run. In «قلت لأحمد» it is the one who answers.",
    "\"holds\" is the ruling, not its evidence. When it is only «نعم», «إي والله» or «لا تجوز», copy it so and give in \"matter\" the question it answers; one word is enough for either.",
    "Of a ruling the author states at length and then gives a name to («وبه قال الشافعي»): its first sentence.",
  ],
  maxim: [
    "\"maxim\" is the rule from its first word («الأصل في الأشياء …» with «الأصل»), without «القاعدة أن», «وضابطه».",
    "\"example\" only where the book gives a case for the rule («مثل»، «كما لو»), not the case it is ruling on.",
    "A rule named and not stated («على مقتضى القاعدة»), or «الأصل بقاء …» said of these people alone: no.",
  ],
  opposite: [
    "Both words with their article when the book writes it («الجهل»، «العلم»); two joined by «و» are copied as one run.",
    "«من الأضداد» (one word with two opposite senses): no. «خلاف» counts when it means the opposite, not when it means another view.",
  ],
  wazn: [
    "\"word\" and \"like\" as the book writes them, a misprint too (tell it in source_issues).",
    "A pattern said of a whole class («ما كان على وزن فَعالِ»): its first example is \"word\"; no example, no.",
  ],
  gender: [
    "\"is\" is one of the English words masculine, feminine, both. «يذكّر ويؤنّث», «وقد تذكّر» and two scholars who differ are both.",
    "A word masculine in one of its senses only: \"says\" holds the sense too. A pattern («مفعال يستوي فيه المذكر والمؤنث») with a word beside it: that word; alone, no.",
  ],
  taadi: [
    "\"verb\" in the form the entry heads it with, past where there is one («عفا»); where the passage has only a present, the past of that verb («يعطي»: أعطى); a verbal noun when it has only that. \"how\" is one of the listed values. \"with\" as the passage has it («الباء» or «عن»).",
    "A list of verbs under a rule, and a poet blamed for one line («عدّاه بالباء ضرورة»): no. A line the book explains without blame («عدّاه بإلى لأن فيه معنى …») counts.",
  ],
  mathal: [
    "\"proverb\" is the proverb alone, without «وفي المثل», without a «هو» of the example and without its explanation. A line of poetry that became a proverb counts, and so does one that is also a hadith when the book gives it as a proverb.",
    "\"means\" is what it says or what it is said for; both in one run when they follow one another. The grammar of it («أي عرفتهم») is no meaning. \"from\" is who said it first.",
  ],
  measure: [
    "«والرطل اثنتا عشرة أوقية»: \"unit\" is «الرطل», \"equals\" is «اثنتا عشرة أوقية». Where several units follow one another, take the one at the place.",
    "\"where\" is a land, a people or a time («بمكة»، «الحجازيين»، «لما ولي خالد»).",
  ],
  coined: [
    "\"term\" is the Arabic that stands for the foreign word, all of it («الدوران المحوري»), without «ما يسمى» or a title before a name (القديس، الدكتور). When the Arabic only spells the foreign name (باريس Paris), it still counts.",
    "\"kind\": a people, a god and an everyday word are other. \"means\" is what the writer says the thing is, one word or more; what he tells about it is no meaning.",
  ],
  tafsir: [
    "\"says\" is his explanation alone, up to where the next speaker, «والمعنى» or the author's own words begin; the word he explains may stand at its head.",
    "\"who\" in «عطاء عن ابن عباس» is ابن عباس. \"verse\" when the passage prints its number, or when you are sure of it; of several, the one his words are on.",
    "His words on recitation or on commentary in general: no.",
  ],
  wujuh: [
    "«الوجه الثاني: الأمة يعني السنين»: \"word\" is «الأمة», \"means\" is «السنين»: the word as it stands at the place, not the chapter's.",
    "Where the way is the plain sense («العفو بعينه»), copy that. The first words that give the meaning, not their repetition below.",
  ],
  sariqa: [
    "\"line\" is the first half of the later line. \"earlier\" is the one he took it from, the nearest before him when it passed through several.",
    "«من قول الآخر», «قول القائل»: the earlier poet is unnamed: no. A pronoun counts only when the lines before leave one man.",
  ],
  riddle: [
    "\"opens\" is the riddle's first half line or first words. \"answer\" is the thing meant, also when only a part of it is told; a riddle of grammar has none.",
    "Two places in one riddle: the same record twice.",
  ],
  tale: [
    "\"opens\" begins with the tale's own first word: «زعموا أن», «حكي أن», «حكاية» are left out.",
    "A tale has something that happens and what came of it. One deed told in a sentence, with nothing after it, is news: no.",
    "\"about\": a king with anyone is kings; people with an animal that speaks is animals. \"lesson\" may stand before the tale. \"young\" is true unless a parent would stop reading.",
  ],
  synonym: [
    "\"word\" is the word the entry is about, or the first named, alone, with what it governs only when it means nothing without it.",
    "Two patterns of one root said to mean the same («التذذت وتلذذت بمعنى») count; the same word in another vowelling («لغة فيه») does not.",
  ],
  idiom: [
    "\"says\" begins after «يقال» or «تقول العرب»; it is two words or more that mean together what they do not mean apart. A verse of the Quran quoted as an example is not the expression.",
    "«ومن المجاز» with several: the first the book explains. An expression with no meaning given, or two words that show the sense of one («رمى بالزوراء أي القوس»): no.",
  ],
  usage: [
    "\"rule\" holds the limit itself («لا يقال إلا في الشر»), from «لا» or «إنما», without the examples and the reason after it.",
    "«لم يستعمل», «لم يسمع منه فعل», «لا يجمع إلا نادرًا» count. \"word\" as it stands there, or the whole phrase when the phrase is what is limited.",
  ],
  shadh: [
    "\"form\" is the word itself, not its meaning; \"rule\" is a form too («والقياس استحاذ») or the vowel named («الكسر»); when the book gives only the rule and no form, the words of the rule.",
    "Ibn Faris's «ومما شذّ عن الباب» speaks of meaning: no. A شذوذ the author raises only to deny it: no.",
  ],
  ibdal: [
    "\"word\" is the word as it is said now. \"was\" is the older form when the book gives it, else the letter («الواو»). Several words under one change: the first.",
    "A rule with no word («تقلب الواو ياء»), a change the book says did not or would have happened, a vowel alone, and «مقلوبه» as a heading in al-Muhkam: no.",
  ],
  voice: [
    "\"of\" is the thing itself («الأسد»)، without «صوت» and without when it sounds; leave it out when no owner is named.",
    "\"sound\" is the sound's name; its verb when the book gives only that («أرزم الرعد»). The article may be kept or left.",
  ],
  sort: [
    "\"of\" is what comes after «ضرب من», with the adjective that names the kind («البصل البري»); the rest of the description goes in \"says\", one word or more.",
    "When only a verb stands for the thing («ونعبت الناقة وهو ضرب من السير»), copy the verb.",
  ],
  group: [
    "\"of\" is what the group is made of («الخيل»), without «جماعة» and «ونحوها», with the words that set its members apart («الناس المختلطون»), not with what they do.",
    "Two names for one group: the first. \"count\" is the first number told of it; a number after «وقيل» belongs to another opinion. «القليلة» is no number.",
  ],
  recited: [
    "\"opens\" is the first half line. \"when\" is the shortest run that tells what happened, nearest the verses; one word more than nothing is enough («وقد صلب»).",
    "«وقال يمدح فلانًا» counts, and \"when\" is «يمدح فلانًا». The poet from the heading when the passage does not name him; one who recites another's verses: the poet, if named.",
  ],
  best: [
    "\"about\" is the subject («وصف الخيل»، «الهجاء»), without «أحسن ما قيل في»; where it is inside the word («أرثى بيت»، «أمدح بيت») copy those words.",
    "\"opens\" is the first half line of the piece praised. «من أحسن ما قيل» counts. \"who\" and \"judge\" are names: «بعضهم», «المحدث» and the author himself are left out.",
  ],
  teacher: [
    "One name to an item, as the book writes it, without «الشيخ»، «الإمام»، «القاضي»; a by-name that is his name stays («مجد الدين القشيري»). «عن والده» counts. A teacher's teacher does not.",
    "\"studied\" is the subject («الفقه»); from «تفقّه على» alone it is left out. \"pupil\" always, from the heading when the passage does not name him.",
  ],
  laqab: [
    "\"known\" is the name alone («الجاحظ»، «ابن خلكان»), without «المعروف بـ». The particle written onto it may be left off. Two names at the place: the one its words are on.",
    "\"person\" is his name before it, up to his نسبة, without «نزيل …»; for one with no name, the words that tell who he is («غلاما تركيا»). \"why\" also when it is a descent or a town («نسبة لـ …»).",
  ],
  office: [
    "\"post\" as the book has it («قضاء دمشق»، «تدريس النظامية»); a post he was put out of counts too. Two posts after one verb: the first. \"where\" only when the place is not inside the post.",
    "\"who\" always: the man of the entry from its heading when the passage does not name him. Of two years, the first.",
  ],
  journey: [
    "\"to\" is the name of the town, the well or the halt, without «مدينة»، «حصن»، «قرية» where the name stands without it.",
    "\"took\" is how long or how far; the date only when there is neither. \"saw\" is the first thing he says of the place itself, not where he lodged.",
    "One arrival told at two places: the same record twice. A line of verse or a letter that only speaks of travel: no.",
  ],
  awail: [
    "\"did\" begins with the verb after «أول من» («خط بالقلم»); where it ends in a pronoun («وليها», «كتب بها»), run on or begin elsewhere so that the thing is named.",
    "\"who\" is a name: «وهم أول من» with nobody named is no. A charge an enemy makes, which the book only reports: no.",
  ],
  building: [
    "\"building\" is the thing with its name («مدرسة بهراة»، «مدينة همذان» where the book writes «بنى مدينة»). Several in a row: the first.",
    "\"who\" is the builder's name without his praise, from the heading when the passage does not name him. \"year\" is the year it was built or opened, no other. \"where\" is the town.",
  ],
  star: ["\"name\" as it stands there, without «و»; a group («السعود») is a star here too. \"says\" is what is said at the place, to the end of that sentence; not what the book then calls wrong."],
};
for (const k of Object.keys(RECORD_KINDS)) GUIDES[k] = { ...RECORDS, same: [...RECORDS.same, ...(RECORD_SAME[k] ?? [])] };
/** The kinds that share one guide. */
GUIDES.wd = {
  hard: ["One person or null. Never pick a candidate because he is the best known, or the only one offered."],
  same: [
    "Take what the passage says of him (his lineage, his town, whom he hears from or speaks to, his poem, the time it speaks of) and hold it against each candidate's label, description and dates. What you know of the candidate may be used to read his description; it does not take the place of a sign in the passage.",
    "One candidate, whose name is the whole name given, whose time fits, and nothing in the passage against him: he is the answer. A short name (a first name, a kunya) that many men bear, with no other sign: null.",
    "A tribe called by its forefather («بني مجاشع بن دارم») names the forefather: he is the answer when he is offered.",
    "Two entries of Wikidata for one man: the one whose dates and description say more.",
  ],
  judge: ["Whether the signs in the passage are enough to tell him from a namesake."],
  last: "Read the passage once more with his dates beside it: could he be there?",
};
for (const k of ["occasion", "quotedby", "difev", "record", "place", "sense", "first", "across", "nihaya", "sharh", "books", "nuzul", "takhrij", "pacross"]) GUIDES[k] = GUIDES.links;
/** What each link kind means by its quote, and its near cases: where two models had chosen differently. */
const LINK_SAME: Record<string, string[]> = {
  occasion: ["Begin with the first words of the story and stop before the words that bring in the verse («فقال», «فأنشد»)."],
  nuzul: [
    "Begin after the chain, at the first word of what the Companion or the Successor says («نزلت في…», «كان…», «أن رجلاً…»), and end where his report ends: before «رواه البخاري…», before the next chain, before al-Wahidi's own words about it.",
    "Where al-Wahidi gives several reports for the verse, copy the first that tells the reason. Where he only names who it came down about («قال الضحاك: نزلت في…»), that sentence is the report.",
  ],
  quotedby: ["From the verb that names («قال», «وذكر», «وفي كتاب») to the last word of the name or the title, not what stands between it and the shared words."],
  difev: ["What decides is the word the two prints differ in: its neighbours in the reading may be missing or other in this book. Quote the whole quotation as this book has it, that word inside it."],
  record: [
    "year: the number as printed with its هـ or م, without «سنة» and without «الطبعة الأولى»; where it stands in both calendars, both in one run («1408 هـ - 1988 م»), from the line of the edition. publisher: the house's name, without «الناشر». place: the city. editor: the name, without «تحقيق». title: without the author.",
    "When the catalogue line and the title page both give a field, take the title page's words.",
  ],
  place: [
    "Copy what \"unit.text\" holds: if ours opens with the chain, so does your copy; if it has only the text, leave the chain out. Never the number, the chapter's heading or the comment after it.",
    "A copy that has the same text with a word or two otherwise, or without the chain, is the unit: showing that difference is what the task is for.",
    "The same narration by another chain, or another narration of the same story, is not the unit: no.",
  ],
  sense: [
    "yes when a reader could put one dictionary's words for the other's in the same sentence, also where one is a little wider or narrower. no when the other gives only a neighbouring sense, another use of the root, or the word without its meaning.",
    "The quote is the word and its explanation: no verse, no name of who said it, no second sense.",
  ],
  first: [
    "The sense must be plain from the sentence itself. A saying or a verse in which the word stands without any sign of its meaning is no.",
    "Its opposite beside it shows the sense («ناسئا غير ناجز», «كال وناجز»), and so does its cause in the words just before: yes, with those words in the quote.",
    "A form of the word with an article, a pronoun, another tense or its plural is the word.",
  ],
  across: ["From the first word of the name to the last thing the book says of him, his codes left out; a long entry: his name, his death year and the judgement's sentence are in one run, or the run ends at the name's end."],
  nihaya: ["From the word explained to the end of its meaning («العلات: الذين أمهاتهم مختلفة…»). When the book explains two words of the narration, take the first. The word must be in unit.text: a passage that quotes another wording of the narration and explains a word yours does not have is a no."],
  sharh: ["Read unit.text first. The explanation is what the commentator says in his own words of this narration or verse; take the first place in the passage where he does, from its first word (after «قوله …» and the quoted words) to the end of that sentence."],
  books: [
    "I'rab is the case or the place of a word, its sign, its role, what governs it, or how it is built (مبني). What a word means, how it is read (القراءة) or what it is derived from is not: if the passage gives only that, no.",
    "Quote the i'rab of one word, the first the passage gives for this verse, to the end of that sentence.",
  ],
  takhrij: ["\"ours\" and \"theirs\" as each chain writes him, also when it writes only «أبيه» or «جده»: then find him by the man before him, and say same only when both chains mean one man. A chain that ends without a Companion (مرسل) ends in its last man."],
};
for (const [k, l] of Object.entries(LINK_SAME)) GUIDES[k] = { ...GUIDES.links, same: [...GUIDES.links.same, ...l] };
GUIDES.verse = { ...GUIDES.meter, hard: ["Never change, add or drop a letter: vowel the verse as this book writes it, even where a diwan has it otherwise.", "Each verse may be of another poem: settle its meter by itself when the rhyme or the meter changes."] };
GUIDES.lost = { ...GUIDES.meter, hard: [GUIDES.meter.hard[0], "yes only when the book gives the verse to this poet by name, before it: «وقال الفرزدق», «ومن قول جرير», and also «جاءت لجرير وفيها»."], same: [...GUIDES.meter.same, "said: from the naming verb to the last word of the name («وقال كعب بن زهير»).", "When the book's misprint breaks the verse («فقري» for «فقرّي»), and no reading of its letters scans: \"unscannable\": true, with the \"reason\"."] };

const list = (h: string, l: string[]) => (l.length ? [h, ...l.map((x) => "- " + x)] : []);
/** The guide of a section as the agent reads it, or null. */
export function guideFor(section: string): string | null {
  const g = GUIDES[section];
  if (!g) return null;
  return [
    "HOW TO DO THIS WELL",
    ...list("No exceptions:", g.hard),
    ...list("One way to write it, so that two agents who mean the same send the same:", g.same),
    ...list("Your own judgement (nobody will tell you what others answered):", g.judge),
    "Before you send: " + g.last,
  ].join("\n");
}
