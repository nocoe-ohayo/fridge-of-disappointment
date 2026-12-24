(function(root){
'use strict';
// The blessing is trusted application copy, not downloaded or user-provided text.
// A style/dialect falls back to its underlying standard language.
const messages={
 en:['🎆 Happy New Year! 🎉','May your fridge be full, your life full of wonderful surprises, and your year filled with health, happiness and fulfilled wishes. Wishing you and your loved ones joy! ❤️','New Year greeting'],
 'zh-Hans':['🎆 新年快乐！🎉','愿新的一年，你的冰箱满满当当，生活充满惊喜，平安健康，所愿皆成。祝你和你爱的人幸福快乐！❤️','新年祝福通知'],
 'zh-Hant':['🎆 新年快樂！🎉','願新的一年，你的冰箱滿滿當當，生活充滿驚喜，平安健康，所願皆成。祝你和你愛的人幸福快樂！❤️','新年祝福通知'],
 ja:['🎆 あけましておめでとうございます！🎉','冷蔵庫はいっぱいに、毎日は素敵な驚きでいっぱいに。健やかで願いが叶う一年になりますように。あなたと大切な人たちに幸せを！❤️','新年のお祝い通知'],
 ko:['🎆 새해 복 많이 받으세요! 🎉','냉장고는 가득하고, 일상은 기쁜 놀라움으로 가득하며, 건강하고 소원이 이루어지는 한 해가 되기를 바랍니다. 여러분과 사랑하는 분들 모두 행복하세요! ❤️','새해 인사 알림'],
 es:['🎆 ¡Feliz Año Nuevo! 🎉','Que tu nevera esté llena, la vida te sorprenda para bien y el año te traiga salud, alegría y sueños cumplidos. ¡Felicidad para ti y tus seres queridos! ❤️','Felicitación de Año Nuevo'],
 fr:['🎆 Bonne année ! 🎉','Que votre frigo soit bien rempli, votre vie pleine de belles surprises, et votre année riche en santé, joie et rêves réalisés. Tout le bonheur à vous et à vos proches ! ❤️','Vœux de Nouvel An'],
 de:['🎆 Frohes neues Jahr! 🎉','Möge dein Kühlschrank voll, dein Leben voller schöner Überraschungen und dein Jahr voller Gesundheit, Glück und erfüllter Wünsche sein. Alles Gute für dich und deine Liebsten! ❤️','Neujahrsgruß'],
 pt:['🎆 Feliz Ano Novo! 🎉','Que sua geladeira esteja cheia, sua vida repleta de boas surpresas e o ano traga saúde, felicidade e sonhos realizados. Tudo de bom para você e seus entes queridos! ❤️','Mensagem de Ano Novo'],
 ru:['🎆 С Новым годом! 🎉','Пусть холодильник будет полон, жизнь радует приятными сюрпризами, а новый год принесёт здоровье, счастье и исполнение желаний. Благополучия вам и вашим близким! ❤️','Новогоднее поздравление'],
 ar:['🎆 كل عام وأنتم بخير! 🎉','نتمنى أن تكون ثلاجاتكم ممتلئة وحياتكم مليئة بالمفاجآت السعيدة، وأن يكون عامكم عام صحة وسعادة وتحقيق الأمنيات. كل السعادة لكم ولأحبائكم! ❤️','تهنئة العام الجديد'],
 hi:['🎆 नव वर्ष की शुभकामनाएँ! 🎉','आपका फ्रिज भरा रहे, जीवन में खुशियों भरे आश्चर्य आएँ और नया साल स्वास्थ्य, सुख और इच्छाओं की पूर्ति लाए। आपको और आपके प्रियजनों को ढेर सारी खुशियाँ! ❤️','नव वर्ष संदेश'],
 id:['🎆 Selamat Tahun Baru! 🎉','Semoga kulkasmu selalu penuh, hidup dipenuhi kejutan menyenangkan, dan tahun baru membawa kesehatan, kebahagiaan serta terwujudnya harapan. Bahagia selalu untukmu dan orang-orang tersayang! ❤️','Ucapan Tahun Baru'],
 it:['🎆 Buon anno! 🎉','Che il tuo frigorifero sia sempre pieno, la vita ricca di belle sorprese e il nuovo anno porti salute, felicità e desideri realizzati. Tanta gioia a te e ai tuoi cari! ❤️','Auguri di Capodanno'],
 tr:['🎆 Mutlu yıllar! 🎉','Buzdolabın dolu, hayatın güzel sürprizlerle dolu olsun; yeni yıl sağlık, mutluluk ve gerçekleşen dilekler getirsin. Sana ve sevdiklerine mutluluklar! ❤️','Yeni yıl kutlaması'],
 vi:['🎆 Chúc mừng năm mới! 🎉','Chúc tủ lạnh luôn đầy ắp, cuộc sống nhiều bất ngờ thú vị, năm mới bình an, mạnh khỏe và mọi điều như ý. Chúc bạn và những người thân yêu luôn hạnh phúc! ❤️','Lời chúc năm mới'],
 th:['🎆 สวัสดีปีใหม่! 🎉','ขอให้ตู้เย็นเต็มไปด้วยของอร่อย ชีวิตมีแต่เรื่องดี ๆ สุขภาพแข็งแรง มีความสุข และสมหวังทุกประการ ขอให้คุณและคนที่คุณรักมีความสุข! ❤️','คำอวยพรปีใหม่'],
 eo:['🎆 Feliĉan Novjaron! 🎉','Via fridujo estu plena, via vivo plena de agrablaj surprizoj, kaj la nova jaro alportu sanon, feliĉon kaj plenumiĝintajn dezirojn. Feliĉon al vi kaj viaj amatoj! ❤️','Novjara bondeziro'],
 eu:['🎆 Urte berri on! 🎉','Zure hozkailua beteta egon dadila, bizitza ezusteko atseginez betea, eta urte berriak osasuna, zoriona eta ametsak betetzea ekar diezazula. Zoriontasuna zuri eta zure maiteei! ❤️','Urte berriko agurra'],
 ga:['🎆 Athbhliain faoi mhaise daoibh! 🎉','Go raibh do chuisneoir lán, do shaol lán d’iontais áille, agus go dtuga an bhliain nua sláinte, sonas agus comhlíonadh mianta duit. Gach rath ort féin agus ar do mhuintir! ❤️','Beannachtaí na hAthbhliana'],
 yue:['🎆 新年快樂！🎉','願新一年你個雪櫃滿滿當當，生活充滿驚喜，身體健康，心想事成。祝你同你愛嘅人幸福快樂！❤️','新年祝福通知']
};
function language(locale='en'){
 const id=String(locale).toLowerCase();
 if(id==='yue'||id.startsWith('yue-'))return 'yue';
 if(id.startsWith('zh-hant')||id.startsWith('zh-tw')||id.startsWith('zh-hk'))return 'zh-Hant';
 if(id.startsWith('zh'))return 'zh-Hans';
 const primary=id.split('-')[0];return Object.hasOwn(messages,primary)?primary:'en';
}
function copy(locale='en'){const [title,body,setting]=messages[language(locale)];return {title,body,setting}}
function nextOccurrence(now=new Date()){
 if(!(now instanceof Date)||!Number.isFinite(now.getTime()))return null;
 const candidate=new Date(now.getFullYear()+1,0,1,0,0,0,0);
 return candidate;
}
function due(now=new Date(),lastYear=0){return Number.isFinite(now.getTime())&&now.getMonth()===0&&now.getDate()===1&&now.getHours()===0&&now.getMinutes()===0&&now.getFullYear()>lastYear}
const api=Object.freeze({messages,language,copy,nextOccurrence,due});
if(typeof module==='object'&&module.exports)module.exports=api;else root.FridgeNewYear=api;
})(globalThis);
