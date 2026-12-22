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
    same: ["\"why\" names what decides it: the rule, the word it depends on, the letter seen on the page, or the sentence in the source."],
    judge: ["\"both\", where it is offered, is for two analyses that scholars do hold side by side, not for doubt."],
    last: "for each place, put your pick into the text and read the sentence again: does it stand?",
  },
  source: {
    hard: [
      "Bring only what you opened yourself and saw our lines in. Never write an address from memory: one that does not open, or does not hold the text, is refused.",
      "Never copy our lines into \"says\" or anywhere else as if the page had them: the program reads the page.",
      "Do not sign in, pay, pass a barrier or take a text from a site that forbids it. An address must open for anyone.",
    ],
    same: ["One address for one source: the page the text is on, not the site's front page or a search result."],
    judge: [
      "Search by the opening words between quotation marks first; then by title and author; then by the names the book went by; then in old spellings and in Latin letters (Diwan, Dīwān, Divan).",
      "Look where old prints are: archive.org, the HathiTrust and Google Books records, Gallica, the libraries of Berlin, Munich, Halle (MENAdoc), Leiden and Cairo, Qatar Digital Library; and for typed texts Arabic Wikisource, al-Maktaba al-Shamela, and the sites of poetry.",
      "A print of another editor, or from another manuscript, is worth more than a second copy of ours. If a page says it was typed from the very print we hold, say so in \"looked\" and go on searching.",
      "Two sources that differ from ours are more useful than five that repeat it.",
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
      "A pair: the two words alone, each once, the two that stand nearest each other.",
      "A mark that runs from the first half of a line into the second is copied with the «…» that stands between them, as the task's text has it.",
      "contrast (مقابلة): two or more things answered in order by their opposites: mark the whole of it, and do not mark its words again as antithesis.",
      "Go line by line, and ask of every line the six questions in this order: simile? metaphor? metonymy? antithesis? contrast? wordplay? Mark every clear one, not the best few. Name the lines where you found nothing in \"none\": [3, 7]: a line without a mark that is not there is refused.",
      "An image carried through a line is one metaphor for each borrowed word that stands alone («دجا ظلامي», «وكوكبي داج»), not one for the whole line.",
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
      "Each name once, where it first comes; the same man by another name (his kunya) is a mark of his own.",
      "A famous person, beloved (ليلى، هند) or prophet used as a likeness is still person.",
    ],
    judge: ["A word that may be a name or a common word (سعاد, ربيع, سلمى / صالح) is a name when the sentence needs a person or a place there."],
    last: "Go through the text once more word by word for the places: they are missed most.",
  },
  purpose: {
    hard: ["One to three labels. Judge by what the poem does, not by single words: a wine cup in a praise poem does not make it خمر."],
    same: [
      "Ask: if the poet had to say in one word why he said this poem, what is it? That label alone is the usual answer. Add a second only when a third or more of the lines serve it, a third only when the poem falls into three clear parts.",
      "A love opening (نسيب) of a few lines before praise is not غزل. A closing line of wisdom is not حكمة.",
      "مدح praises a living other; فخر praises the poet or his people; رثاء praises the dead. هجاء wounds an enemy; عتاب blames someone he still wants; اعتذار asks to be forgiven; شكوى complains of time, illness or people and asks nothing. حنين longs for a home or days gone; غزل for a person. زهد turns away from the world; وعظ speaks to a listener and tells him what to do; حكمة states what is true of life. وصف is for a poem whose subject is the thing described. A poem in praise of the Prophet is مدح.",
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
    ],
    judge: ["If a piece can be read two ways, ask what a reader would look it up for: the meaning is sense, what proves it is example, verse, quran or hadith."],
    last: "Count the senses: would a reader who sees only the sense pieces know every meaning the entry gives?",
  },
  proverb: {
    hard: ["The pieces, joined, are the entry. The first is the proverb, whole. What anyone says is never left inside gloss: a person's name with his verb is authority."],
    same: [
      "meaning: what the proverb says as a whole, or what it is said for («يضرب…», «معناه…», «يريد أنكم…», «أي من استرعى الذئب فقد وضع الأمانة في غير موضعها»), to the end of that sentence. Another meaning is another piece. An explanation of the whole proverb is meaning even without «يضرب».",
      "gloss: the explanation of one word («الفليقة الداهية», «يقال أهلكه وذهب به») or its grammar; glosses of the same word that follow one another are one piece. story: what happened, from its first sentence to its last, in one piece; a verse spoken in it is a verse piece, and the story goes on after it.",
      "authority: every «قال فلان», «وقالوا», «وقيل», «أخبرنا… قالوا», «وقلت في معنى المثل», up to the first word of what is said. A saying of someone told inside the story stays in the story. text: how the entry is tied to another («وهو في معنى المثل الأول», «وهذا خلاف الأول»).",
      "said_by: only the name after «أول من قاله» or «المثل لـ»; the words before the name are authority.",
      "A verse is one piece with both its halves; two verses that follow one another are two pieces.",
      "و and ف stay at the head of the piece they open.",
    ],
    judge: ["text is for what is none of these: if you have used it for more than a few words, look again."],
    last: "Would a reader who opened only meaning and story understand the proverb?",
  },
  lemma: {
    hard: [
      "The root is the root of the word's origin: the weak letter comes back (قال → قول, باع → بيع, دعا → دعو, رمى → رمي, قضاء → قضي, ماء → موه, اتّقى → وقي, اتّخذ → أخذ), the hamza is a letter, a doubled letter is written twice (شدّ → شدد), and added letters go (استخرج → خرج, انكسر → كسر, مكتوب → كتب).",
      "function is only the fixed list: prepositions, conjunctions, pronouns, demonstratives, relatives, question words, إنّ and its sisters, لم، لن، قد، يا. كان and ليس are verbs. كلّ، بعض، غير، قبل، بعد، عند، تحت، فوق are nouns.",
    ],
    same: [
      "Judge the word in its line, not alone: «ذهب» is a verb or gold; «علي» is a name or على with ي.",
      "name: a proper name only (a person, a place, a tribe, الله). A nisba or a title is a noun with its root.",
      "A masdar, a participle, an adjective are nouns. An imperative is a verb.",
      "كنا، كنت، ليس، لست are verbs (كون, ليس). ذو، ذا، ذات meaning «owner of» are nouns of the root ذو. Whether the last weak letter of a root is و or ي is not compared: write the one the dictionary heads its entry with.",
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
    ],
    judge: ["The program's hint is right more often than not for long names, and wrong most for single names: check those first."],
    last: "Go down the chain: can each man have met the next? Their generations must be neighbours or the same.",
  },
  structure: {
    hard: ["verse only for real verse: two halves that scan and, where there are more, one rhyme. heading only for words that name what follows, at most 15."],
    same: ["A heading is marked without its number or brackets, with باب / فصل / ذكر when they open it. Each verse is a mark of its own, both halves, without «قال الشاعر»."],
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
    same: ["A short name (زيد بن أسلم) is the man the chains of this generation mean by it; where two men share it, the one of a fitting generation who is known to have met the narrator, or none."],
    judge: ["A link is right when the Taqrib entry is the man al-Mizzi means: his name, his generation and his town fit."],
    last: "Read each link again: would al-Mizzi have meant this man?",
  },
  gist: {
    hard: ["The author's own sentences, copied exactly: never a word of yours. One to three, each whole, 8 to 60 words."],
    same: ["Take the sentence that states the subject, the rule or the story's point, not an example, a chain of narrators, a verse or a quotation from another book. Where the part treats one subject, one sentence may be enough."],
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
    hard: ["The clauses of a run end on the same letter at a pause, and follow one another. A clause is copied whole."],
    same: ["Cut a clause at the natural pause, after its last word; the و that opens the next clause belongs to the next. Take a run as far as it goes; when the letter changes, a new run begins. Two clauses that share only ا or ه at the end need the letter before it to agree too."],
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
  titlepage: {
    hard: ["Only what this page prints, word for word. What you know about the book is not on the page."],
    same: ["The title page is the one with the title, the author and the press, not the cover or the half-title. title: the title's own words with its subtitle, without «كتاب» only if it is not printed. author: his name as printed, with his titles. year: as printed, with هـ or م."],
    judge: ["«بشرح» names a commentator: he is the author when the book is the commentary, the editor when he only prepared the text."],
    last: "Point at each field on the image: where is it printed?",
  },
  hand: {
    hard: ["Only what this photograph shows. Type the words as the copyist wrote them, his spelling and his missing hamzas too; a word you cannot read is …, never a guess from what you know of the book. A verse of the Quran or a hadith in the line is never typed: … stands for it."],
    same: [
      "The main text is the block the page is ruled for: not the margins, not the words between the lines, not the page number, not the library's stamp. A heading inside that block counts as a line.",
      "Count the lines on the image twice, from the top and from the bottom. Two halves of a verse side by side are one line.",
      "vowels: \"none\" when only dots and a rare mark stand there, \"full\" when nearly every letter has its mark, \"some\" for all between.",
      "script: «نسخ» and «معتاد» are the two most often confused: «نسخ» keeps one height and one slant through the page; «معتاد» is a quick hand that does not.",
      "The page meant is the one that fills the photograph. What shows of the facing page at its edge is not counted and not typed.",
    ],
    judge: ["Name the script from the shapes of the letters (ح، ع، ك، ى at a word's end), not from the country or the century."],
    last: "Zoom in on the first and the last line once more: does each word you typed stand there?",
  },
  colophon: {
    hard: ["Only what is written. A verse of the Quran or a hadith among the closing words is never typed: put … in its place."],
    same: [
      "The copyist's closing words begin at «تم» or «وكان الفراغ من» and end where he stops writing. The author's own end of the book («وكان الفراغ من تأليفه») is not the copyist's: look for «من نسخه» or «على يد».",
      "scribe: his name with its father and its نسبة, without «العبد الفقير» and the like. place: the town or school alone. year: the Hijri year as a number, also where it is written in words or in letters (أبجد).",
    ],
    judge: ["A year of the owners' notes or of a reader's note is not the year of the copying."],
    last: "Is the date the copyist's, and not the author's?",
  },
  modern: {
    hard: ["Only a name Arabic writers already use, with the page that shows it. A name you made up, or a translation no page has, is refused by the program and spoils the work."],
    same: [
      "arabic: the term alone, singular, without the article where the page allows it. When writers use two or three names, give them all, the most used first.",
      "The page must use the term in this sense: read the sentence round it. The same words in another science prove nothing.",
      "quote: copy it from the page as it stands, from four words up, with the term inside it. The program opens the page and looks for these very words.",
    ],
    judge: ["Search with the English name, then the French one, then the meaning in Arabic. University lessons, ministries' glossaries and journals settle more than a news story does."],
    last: "Would an Arabic-speaking specialist know the thing from this name?",
  },
  amiya: {
    hard: ["Never invent an origin. When the dictionaries and the sounds do not show it, send \"unknown\": true."],
    same: [
      "from: the tongue the word came into Arabic speech from; a Persian word that came through Turkish is «تركي». A compound of two Arabic words («إيش» from «أي شيء») is «عربي»: the root is that of its main word.",
      "root: three or four letters as the old dictionaries head it.",
      "fusha: words a reader of today knows, the nearest in meaning first; the same root first when it still has that meaning.",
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
    same: ["name: from the first word to before the first nisba, kunya or judgement. nisbas: each alone, in order, with ال, not «مولاهم» and not a trade he is not named by. grade: the whole judgement («صدوق يهم», «ثقة حافظ فقيه»), not its first word. books: every code at the end, in order; «تمييز» and «سي» are codes."],
    judge: [],
    last: "Is every word of the entry in one field, or left out on purpose?",
  },
  citation: {
    hard: ["A quotation is the author's use of another text's words, at least four in a row. Words that merely resemble are not one."],
    same: ["Begin and end where the quoted words begin and end: not «قال تعالى», not the comment after. A quotation broken by a comment is one claim for each piece."],
    judge: ["Look where an author quotes: after قال، أنشد، كقوله، ومنه, and where the language changes its pace."],
    last: "Read the part a second time only for verses quoted with no introduction.",
  },
  evidence: {
    hard: ["Every verse the entry quotes, in its order, with the entry's own words. The poet is the one the entry names, not the one you know."],
    same: ["A رجز line is a verse: where the lines all rhyme («… الحرقوص * … اللصوص * … المرصوص»), each is a verse of its own, in sadr, with no ajuz. Its last foot may be cut short, مفعولن or فعولن for مستفعلن: that is still رجز, not unscannable. «لابن مقبل»: the name is ابن مقبل. «قال الراجز», «أنشد ابن الأعرابي» name no poet: null. «قال ذو الرمة يصف…» is ذو الرمة."],
    judge: ["Half a verse or a few words cut by the dictionary is a fragment, not an unscannable verse."],
    last: "Count the words أنشد، قال، وقوله in the entry: has each been answered?",
  },
  morph: {
    hard: ["The word must stand in the entry and be of this root: a word of another root quoted in an example is not.", "bab is what this entry says of this root, not what the next entry in the passage says of another."],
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
    "Leave out a field the passage does not give. Never fill it from what you know.",
  ],
  judge: ["What the book means where it says it shortly, and whether it says it at all."],
  last: "Read each record alone, without the passage: does it say what the book says?",
};
const RECORD_SAME: Record<string, string[]> = {
  lahn: ["\"right\" and \"wrong\" are the two forms alone («النبق» and «النبق»). When only the vowels differ and the passage has none, copy in \"why\" the words that tell them («بكسر الباء»)."],
  dialect: ["\"people\" is the tribe or the land with «أهل» or «بني» («أهل الحجاز»), without «لغة»."],
  dabt: ["«بفتح أوله» counts the letters without the article. Vowel the last letter only when the book does."],
  plural: ["\"word\" is the singular also when the book gives the plural first («والواحد …»)."],
  farq: ["\"differ\" runs over both sides: what the book says of the first and of the second."],
  term: ["\"means\" begins after «هو» or «عبارة عن» and ends before the examples and the objections."],
  nahw: ["\"who\" is the name with its «أبو» or «ابن», without «قال» or «مذهب»; several who hold one view are copied as one run."],
  qiraa: ["\"readers\": each reader or group by itself («حمزة», «الكسائي», «الباقون»). \"how\": the words that tell the reading, not its reason or its meaning."],
  waqf: ["\"at\" is the last word or words before the stop."],
  person: ["\"name\" runs from the entry's first word to the end of his lineage or his last نسبة. \"known\" only where the entry says so («المعروف بـ», «الملقب», «ابن …»)."],
  town: ["\"where\": the words that place it («من أعمال الري», «بين مكة والبصرة»), not its history."],
  event: ["One place, one event: where a paragraph tells several, take the first after the place's words."],
  works: ["Each title by itself, without «كتاب», «وله» or what the book says of it. The author may stand well before the place."],
  letter: ["\"opens\" is the first words of the letter or speech itself, after «أما بعد» only when it begins there; «بسم الله» counts as its opening."],
  saying: ["\"says\" is the saying alone, without «قال» and without what follows it. A verse of poetry is not a saying: no."],
  drug: ["\"uses\": one ailment or effect in each («السعال», «وجع المفاصل»), without «ينفع من»."],
  tafsir: ["\"says\" is his explanation alone, up to where the next speaker or the author's own words begin."],
  opposite: ["Both words with their article when the book writes it («الجهل»، «العلم»)."],
  mathal: ["\"proverb\" is the proverb alone, without «وفي المثل» and without its explanation. A line of poetry that became a proverb counts."],
  measure: ["«والرطل اثنتا عشرة أوقية»: \"unit\" is «الرطل», \"equals\" is «اثنتا عشرة أوقية». Where several units follow one another, take the one at the place."],
  coined: ["\"term\" is the Arabic that stands for the foreign word, without «ما يسمى» or «المعروف بـ». When the Arabic only spells the foreign name (باريس Paris), it still counts."],
  wujuh: ["«الوجه الثاني: الأمة يعني السنين»: \"word\" is «الأمة», \"means\" is «السنين»."],
  tale: ["\"opens\" begins with the tale itself, after «زعموا أن» or «حكي أن» only when it begins there."],
  synonym: ["\"word\" is the word the entry is about, or the first named; a form of the same word («لغة فيه») is no second word."],
  idiom: ["\"says\" begins after «يقال» or «تقول العرب»; it is two words or more. A verse of the Quran quoted as an example is not the expression."],
  usage: ["\"rule\" holds the limit itself («لا يقال إلا في الشر»), without the examples after it."],
  shadh: ["\"form\" is the word itself, not its meaning; \"rule\" is a form too («والقياس استحاذ»)."],
  ibdal: ["\"was\" is the older form when the book gives it, else the letter («الواو»)."],
  voice: ["\"of\" is the thing itself («الأسد»)، without «صوت»."],
  sort: ["\"of\" is what comes after «ضرب من» («الثياب»); the rest of the description goes in \"says\"."],
  group: ["\"of\" is what the group is made of («الخيل»), without «جماعة»."],
  recited: ["\"opens\" is the first half line. \"when\" is the shortest run that tells what happened."],
  best: ["\"about\" is the subject («وصف الخيل»، «الهجاء»), without «أحسن ما قيل في»."],
  teacher: ["One name to an item, as the book writes it, without «الشيخ» and other praise where the name stands without it."],
  laqab: ["\"known\" is the name alone («الجاحظ»، «ابن خلكان»), without «المعروف بـ». The particle written onto it may be left off."],
  office: ["\"post\" as the book has it («قضاء دمشق»، «تدريس النظامية»); a post he was put out of counts too."],
  journey: ["\"to\" is the name of the town, the well or the halt, without «مدينة» where the name stands without it."],
  awail: ["\"did\" begins with the verb after «أول من» («خط بالقلم»)."],
  building: ["\"who\" is the builder's name without his praise."],
  fiqh: ["\"who\" as the book names him, without «قال»; several named together are copied as one run. \"holds\" is the ruling, not its evidence."],
};
for (const k of Object.keys(RECORD_KINDS)) GUIDES[k] = { ...RECORDS, same: [...RECORDS.same, ...(RECORD_SAME[k] ?? [])] };
/** The kinds that share one guide. */
for (const k of ["occasion", "quotedby", "difev", "record", "place", "sense", "first", "across", "nihaya", "sharh", "books", "nuzul", "takhrij", "pacross", "wd"]) GUIDES[k] = GUIDES.links;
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
