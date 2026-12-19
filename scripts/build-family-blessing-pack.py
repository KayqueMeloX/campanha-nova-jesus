
"""Builds the Family & Loved Ones Blessing pack sold as the $12 order bump.

Run from the project root: python3 scripts/build-family-blessing-pack.py
Output: public/media/ebooks/Family-Loved-Ones-Blessing-Prayer-Pack.pdf
The prepared guide holds twenty-two prayers and a 7-day household covenant.
"""
import html
from weasyprint import HTML
S=[]
S.append(("Blessings Over Your Children & Future","Children are a heritage from the Lord, offspring a reward from Him. — Psalm 127:3",[
("A Morning Blessing Over My Children","Numbers 6:24-26","The Lord bless thee, and keep thee: the Lord make his face shine upon thee, and be gracious unto thee.",
"Heavenly Father, before the noise of this day begins, I lift each of my children into Your hands. You knew them before they were formed, and You love them more deeply than I ever could. Bless them today, Lord. Keep them in Your care when they walk out of my sight. Make Your face shine upon them in the classroom, at work, on the road, and in every quiet moment when they feel alone. Let Your grace go before them and Your mercy follow behind them. Where the world tries to tell them who they are, let Your voice speak louder: You are chosen, you are loved, you belong to God. I speak peace over their minds and joy over their hearts. In Jesus' name, Amen.",
"My children walk under the blessing and covering of the Lord today."),
("For Their Identity and Purpose","Jeremiah 29:11","For I know the thoughts that I think toward you, saith the Lord, thoughts of peace, and not of evil, to give you an expected end.",
"Lord, You have written a story for each of my children, and it is good. Guard them from lies about their worth. When comparison whispers that they are not enough, remind them that they are fearfully and wonderfully made. Awaken the gifts You placed inside them. Open doors that no man can shut, and close every door that would lead them away from You. Give them a hunger for Your Word and a love for what is true and pure. Let them grow into men and women of courage, kindness, and integrity. I release their future into Your plans, which are higher and better than mine. In Jesus' name, Amen.",
"My children were created on purpose, for a purpose, by a faithful God."),
("Protection Over Their Minds and Friendships","Proverbs 13:20","He that walketh with wise men shall be wise: but a companion of fools shall be destroyed.",
"Father, I pray over the voices that speak into my children's lives. Surround them with friends who will sharpen them, not wound them. Bring mentors, teachers, and companions who love You. Remove every relationship that draws them toward darkness, addiction, or despair. Guard their eyes from what is harmful on screens and their ears from words that poison the soul. Give them discernment beyond their years, so they can recognize what is false and walk away from it. Let peace stand guard over their thoughts at night. Where anxiety has taken root, pull it out and plant Your calm. In Jesus' name, Amen.",
"The peace of God guards my children's hearts and minds in Christ Jesus."),
("A Blessing Over Their Health and Bodies","3 John 1:2","Beloved, I wish above all things that thou mayest prosper and be in health, even as thy soul prospereth.",
"Lord Jesus, You are the Great Physician. I place my children's bodies before You today. Strengthen every cell, every bone, and every breath. Where there is sickness, bring healing. Where there is weakness, bring strength. Protect them from accidents, injury, and disease. Give them restful sleep and wise habits. Help them to honor the body You gave them and to see it as Your temple. And when they are hurting, let them feel Your nearness and know that they are never carried alone. In Jesus' name, Amen.",
"By His stripes, my children are healed and kept."),
("For Their Faith to Become Their Own","Proverbs 22:6","Train up a child in the way he should go: and when he is old, he will not depart from it.",
"Father, I do not want my children to simply know about You. I want them to know You. Reveal Yourself to them personally. Meet them in their questions and doubts. Let them taste Your goodness and see that You are real. Plant Your Word so deeply in their hearts that no storm can uproot it. Where I have failed to model Your love, cover my mistakes with Your grace and let them see You clearly anyway. Raise up a generation in my family that will love You wholeheartedly and carry Your light long after I am gone. In Jesus' name, Amen.",
"As for me and my house, we will serve the Lord."),
("A Blessing Over Generations Yet to Come","Psalm 103:17","But the mercy of the Lord is from everlasting to everlasting upon them that fear him, and his righteousness unto children's children.",
"Eternal God, I pray not only for my children but for their children, and for every generation that will come from my family. Let every generational curse be broken at the cross of Jesus, and let a generational blessing flow in its place. Where my ancestors struggled with fear, addiction, poverty, or division, let my descendants walk in freedom, provision, and unity. Let our family name be known for faith, honesty, and love. May my grandchildren and great-grandchildren call on Your name, and may Your mercy rest on them from everlasting to everlasting. In Jesus' name, Amen.",
"My family line is marked by the mercy and righteousness of God."),
]))
S.append(("Marriage, Unity & Peace Inside the Home","Except the Lord build the house, they labour in vain that build it. — Psalm 127:1",[
("A Prayer to Invite God Into Our Home","Joshua 24:15","...but as for me and my house, we will serve the Lord.",
"Lord, I invite You to be the center of our home. Not a guest, but the foundation. Walk through every room and fill it with Your presence. Let Your peace settle in our kitchen, our living room, and our bedrooms. Drive out strife, bitterness, and every spirit of division. Let our home be a place where people feel safe, loved, and seen. Let laughter return where it has been missing. Let prayer be natural here. Build our house, Lord, because without You our efforts are in vain. In Jesus' name, Amen.",
"This home belongs to the Lord, and His peace dwells here."),
("For Harmony and Gentle Words","Proverbs 15:1","A soft answer turneth away wrath: but grievous words stir up anger.",
"Father, guard the words spoken in our home. Set a watch over my mouth, and help me answer softly when I want to answer sharply. Where we have hurt one another with careless words, bring healing. Teach us to listen before we speak, to seek understanding before we demand to be understood. Let kindness be our first language. When tension rises, remind us that we are on the same side. Let our conversations build up instead of tear down, and let grace season every word. In Jesus' name, Amen.",
"Our words carry life, gentleness, and grace."),
("A Prayer for Forgiveness and a Fresh Start","Ephesians 4:32","And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ's sake hath forgiven you.",
"Lord Jesus, You forgave me when I did not deserve it. Give me that same heart toward my family. I lay down every record of wrongs I have been keeping. I release resentment, old arguments, and the wounds I have rehearsed in my mind. Soften what has grown hard between us. Where I need to ask forgiveness, give me humility. Where I need to give it, give me courage. Let today be a fresh start in our marriage and in our home, washed clean by Your mercy. In Jesus' name, Amen.",
"Forgiveness flows freely in this house, as Christ forgave us."),
("For Patience and Lasting Love","1 Corinthians 13:4,7","Charity suffereth long, and is kind... beareth all things, believeth all things, hopeth all things, endureth all things.",
"Father, love is patient, but I am not always patient. Grow Your love in me. Help me to be slow to anger and quick to show compassion. Renew the affection between my spouse and me. Remind us of why we chose each other, and let our love mature into something deeper than feelings — a covenant held together by You. Protect our marriage from temptation, distraction, and distance. Let us be best friends and faithful partners until the end of our days. In Jesus' name, Amen.",
"Our love is patient, kind, faithful, and held together by God."),
("A Peaceful Night Prayer Over the Home","Psalm 4:8","I will both lay me down in peace, and sleep: for thou, Lord, only makest me dwell in safety.",
"Lord, as this day ends, I lay down every worry at Your feet. Thank You for carrying us through today. Forgive us where we fell short, and heal any hurt we caused one another. Cover our home tonight with Your protection. Station Your angels at every door and window. Give each person under this roof deep and restful sleep, free from fear and nightmares. Let us wake tomorrow renewed, grateful, and ready to love one another better. In Jesus' name, Amen.",
"We lie down in peace, for the Lord makes us dwell in safety."),
]))
S.append(("Healing, Strength & Protection Over Loved Ones","He shall cover thee with his feathers, and under his wings shalt thou trust. — Psalm 91:4",[
("For Aging Parents","Isaiah 46:4","And even to your old age I am he; and even to hoar hairs will I carry you.",
"Faithful Father, I lift up my parents to You. Thank You for the years You have given them and for every sacrifice they made for me. As their bodies grow tired, be their strength. Where memory fades, let Your presence remain. Ease their pain, calm their fears, and surround them with patient, loving care. Give me wisdom to honor them well and grace to serve them with joy. Let their final seasons be filled with peace, dignity, and the certainty of Your love. Carry them, Lord, as You promised. In Jesus' name, Amen.",
"God carries my parents in every season of life."),
("A Prayer for Healing in Sickness","Jeremiah 30:17","For I will restore health unto thee, and I will heal thee of thy wounds, saith the Lord.",
"Lord Jesus, You healed the sick and raised the broken. I bring my loved one before You today [say their name]. You see every symptom, every test result, and every sleepless night. Touch their body with Your healing power. Guide the hands and minds of every doctor and nurse who cares for them. Remove fear from the room and replace it with faith. Whatever the outcome, hold them close and let them feel Your peace that passes all understanding. I believe You are able. In Jesus' name, Amen.",
"The Lord restores health and heals every wound."),
("Protection for Travel and Daily Safety","Psalm 121:8","The Lord shall preserve thy going out and thy coming in from this time forth, and even for evermore.",
"Father, I pray over every road my family will travel today. Guard them in cars, on buses, on planes, and on foot. Keep them alert and protect them from careless drivers, accidents, and harm. Watch over them at work, at school, and in every public place. Hide them from violence and danger. Bring each one safely home tonight. Preserve their going out and their coming in, today and always. In Jesus' name, Amen.",
"My family goes out and comes in under God's protection."),
("For Anxious and Weary Hearts","Philippians 4:6-7","Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.",
"Prince of Peace, some of the people I love are carrying heavy burdens — anxiety, depression, loneliness, and fear. Meet them in the dark places. Quiet the racing thoughts. Lift the weight off their chest. Remind them that they are not forgotten and that their story is not over. Send people to encourage them and give them the courage to ask for help. Wrap them in Your peace like a warm blanket, and let them breathe again. In Jesus' name, Amen.",
"The peace of God guards the hearts of those I love."),
("Strength for Caregivers","Isaiah 40:31","But they that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles.",
"Lord, I pray for every caregiver in my family, including myself. Caring for others is holy work, but it is also exhausting. Renew our strength when we have nothing left. Give us rest, even in small moments. Protect us from bitterness and burnout. Help us to receive help when it is offered. Let us see Your face in the people we serve, and let them see Your love in us. In Jesus' name, Amen.",
"Those who wait on the Lord renew their strength."),
("A Hedge of Protection Over My Family","Job 1:10","Hast not thou made an hedge about him, and about his house, and about all that he hath on every side?",
"Almighty God, place a hedge of protection around my family and everything that belongs to us. Guard our bodies, our minds, our finances, and our relationships. No weapon formed against us shall prosper. Break every plan of the enemy against our household. Let Your angels encamp around us. Where we are vulnerable, be our shield. Where we are weak, be our strength. We are hidden under Your wings. In Jesus' name, Amen.",
"No weapon formed against my family shall prosper."),
]))
S.append(("Prayers for Prodigal, Struggling & Distant Family Members","For this my son was dead, and is alive again; he was lost, and is found. — Luke 15:24",[
("For the Prodigal Who Has Wandered","Luke 15:20","But when he was yet a great way off, his father saw him, and had compassion, and ran, and fell on his neck, and kissed him.",
"Father, You know the one I am thinking of right now — the one who has wandered from You and maybe from us. My heart aches for them. Follow them wherever they go. Interrupt their path with Your love. Let them remember the way home. Soften the hardness in their heart and break every chain that holds them. And when they turn back, Lord, give me a heart like Yours: ready to run, embrace, and celebrate instead of condemn. I will not stop praying. In Jesus' name, Amen.",
"No one I love is too far gone for the reach of God's grace."),
("For a Loved One Battling Addiction","John 8:36","If the Son therefore shall make you free, ye shall be free indeed.",
"Lord Jesus, You came to set the captives free. I bring before You my loved one who is bound by addiction. Break its power. Expose its lies. Surround them with people and resources that lead to recovery. Give them the courage to say yes to help. Protect their life while they are still in the struggle. And guard my heart from despair. I trust that You are working, even when I cannot see it. In Jesus' name, Amen.",
"Whom the Son sets free is free indeed."),
("For Healing a Broken Relationship","2 Corinthians 5:18","And all things are of God, who hath reconciled us to himself by Jesus Christ, and hath given to us the ministry of reconciliation.",
"God of reconciliation, there is distance between me and someone I love. Words were said, hurts were caused, and silence has grown. I ask You to begin healing what I cannot fix on my own. Show me my part and give me humility to own it. Prepare their heart, and mine, for a conversation of grace. Tear down walls of pride. Restore what has been lost, and let love be stronger than the wound. In Jesus' name, Amen.",
"God is restoring what was broken in my family."),
("For Family Members Far From Home","Psalm 139:9-10","If I take the wings of the morning, and dwell in the uttermost parts of the sea; even there shall thy hand lead me.",
"Father, some of my family live far away, and I cannot be with them in their daily struggles. But there is no place they can go where You are not already present. Lead them with Your hand. Comfort them in their loneliness. Provide for every need. Keep our hearts connected across the miles, and bring us together again in joy. In Jesus' name, Amen.",
"Wherever my family is, the hand of God leads them."),
("For Salvation of Unbelieving Loved Ones","2 Peter 3:9","The Lord is... not willing that any should perish, but that all should come to repentance.",
"Lord, You are patient and full of love, not wanting anyone to perish. I pray for my family members who do not yet know You. Open their eyes to see Your goodness. Send the right people across their path at the right time. Let my life be a gentle witness, not a source of pressure. Draw them by Your kindness, and let the day come when we worship You together. In Jesus' name, Amen.",
"My whole household will come to know the saving love of Jesus."),
]))
days=[("Day 1","Covenant of Presence","Lord, we invite You to be the center of our home.","Psalm 127:1"),
("Day 2","Covenant of Protection","We dwell in the secret place of the Most High.","Psalm 91:1"),
("Day 3","Covenant of Peace","Your peace rules in our hearts and in this house.","Colossians 3:15"),
("Day 4","Covenant of Healing","By His stripes, we are healed.","Isaiah 53:5"),
("Day 5","Covenant of Forgiveness","We forgive as Christ forgave us.","Ephesians 4:32"),
("Day 6","Covenant of Provision","My God supplies all our needs.","Philippians 4:19"),
("Day 7","Covenant of Generations","His mercy rests on our children's children.","Psalm 103:17")]
e=html.escape
def prayer(n,p):
    t,ref,v,body,decl=p
    return f'<div class="prayer"><div class="pn">Prayer {n}</div><h3>{e(t)}</h3><div class="verse">&ldquo;{e(v)}&rdquo;<span>— {e(ref)}</span></div><p>{e(body)}</p><div class="decl"><b>Declare aloud:</b> {e(decl)}</div></div>'
parts=[]
parts.append('''<section class="cover"><div class="frame"><div class="brand">MY FAITH SANCTUARY</div><div class="orn">✦ ✦ ✦</div><h1>Family &amp; Loved Ones<br>Blessing &amp; Protection<br>Prayer Pack</h1><div class="sub">Daily Prayers, Scripture Declarations &amp;<br>A 7-Day Household Covenant</div><div class="orn">✦</div><div class="cv">&ldquo;As for me and my house, we will serve the Lord.&rdquo;<br><span>Joshua 24:15</span></div></div></section>''')
parts.append('''<section class="intro"><h2>Welcome, Beloved</h2><p>There is no greater gift you can give the people you love than to carry them to God in prayer. You may not be able to fix every problem, heal every wound, or be present in every room — but you can kneel before the One who can.</p><p>This prayer pack was created for mothers, fathers, grandparents, spouses, and anyone who carries the names of their family close to their heart. Inside you will find twenty-two heartfelt prayers, each anchored in Scripture, along with a simple 7-Day Household Blessing Covenant to help you build a lasting rhythm of prayer in your home.</p><h2>How to Pray Over Your Household</h2><ol><li><b>Set a sacred moment.</b> Choose a quiet time each day — early morning or before bed works beautifully. Even five minutes is enough.</li><li><b>Read the Scripture first.</b> Let God's Word set the tone. Read it slowly, out loud if you can.</li><li><b>Pray with names.</b> Wherever a prayer mentions a child, spouse, or loved one, speak their name. Prayer becomes personal when it carries a name.</li><li><b>Declare the blessing aloud.</b> Each prayer ends with a short declaration. Speaking it out loud strengthens your faith and fills your home with truth.</li><li><b>Walk through your home.</b> Many believers find it powerful to pray in each room, laying a hand on a door frame, a bed, or a family photo.</li><li><b>Listen to the guided audios.</b> Your pack includes three guided audio prayers. Play them in the morning, on your commute, or as you fall asleep.</li><li><b>Keep going.</b> Some answers come quickly; others take years. Every prayer is heard. Nothing spoken in faith is ever wasted.</li></ol><div class="note">&ldquo;The effectual fervent prayer of a righteous man availeth much.&rdquo; — James 5:16</div></section>''')
n=1
for i,(title,epi,ps) in enumerate(S,1):
    parts.append(f'<section class="divider"><div class="snum">Section {i}</div><h2>{e(title)}</h2><div class="orn">✦</div><div class="epi">{e(epi)}</div></section>')
    body='<section class="prayers">'
    for p in ps:
        body+=prayer(n,p); n+=1
    body+='</section>'
    parts.append(body)
parts.append('<section class="divider"><div class="snum">Section 5</div><h2>The 7-Day Household Blessing Covenant</h2><div class="orn">✦</div><div class="epi">Commit thy way unto the Lord; trust also in him; and he shall bring it to pass. — Psalm 37:5</div></section>')
cov='<section class="cov"><h2>How the Covenant Works</h2><p>For seven days, you will set apart a morning and evening moment to bless your household. Each day has a theme, a Scripture, and a declaration. Check the boxes as you go, and write down what God shows you. At the end of the seven days, sign the covenant page as a lasting reminder of your commitment.</p>'
for d,t,decl,ref in days:
    cov+=f'<div class="day"><div class="dh"><b>{d}</b> · {e(t)} <span>{e(ref)}</span></div><div class="row"><div class="cell"><span class="box"></span> <b>Morning:</b> Read {e(ref)} and declare: &ldquo;{e(decl)}&rdquo;</div><div class="cell"><span class="box"></span> <b>Evening:</b> Thank God for today and pray one name aloud.</div></div><div class="lines">Names I prayed for / what God showed me:<br>____________________________________________________________________<br>____________________________________________________________________</div></div>'
cov+='</section>'
parts.append(cov)
parts.append('''<section class="sign"><div class="frame2"><h2>Our Household Covenant</h2><div class="orn">✦</div><p>On this day, I dedicate my home and my family to the Lord. I declare that this household will be a place of prayer, peace, forgiveness, and love. I commit to lift up the names of my loved ones daily and to trust God with every outcome.</p><p class="big">&ldquo;As for me and my house,<br>we will serve the Lord.&rdquo;</p><p>Family members covered in this covenant:</p><p class="ln">_______________________________________________</p><p class="ln">_______________________________________________</p><p class="ln">_______________________________________________</p><p>Signed: _______________________ &nbsp; Date: ______________</p></div></section>''')
parts.append('''<section class="closing"><h2>A Closing Blessing</h2><p>Beloved, the Lord who began a good work in your family is faithful to complete it. Keep praying, even on the days when nothing seems to change. Heaven is moving in ways you cannot yet see.</p><div class="bless">The Lord bless thee, and keep thee:<br>The Lord make his face shine upon thee,<br>and be gracious unto thee:<br>The Lord lift up his countenance upon thee,<br>and give thee peace.<br><span>Numbers 6:24-26</span></div><p class="c">With love and prayers,<br><b>My Faith Sanctuary</b></p></section>''')
css='''
@page{size:Letter;margin:0.85in 0.85in 0.9in;background:#fffaf0;
 @top-center{content:"Family & Loved Ones Blessing & Protection Prayer Pack";font-family:Georgia,serif;font-size:8pt;color:#b88812;letter-spacing:1px}
 @bottom-center{content:"My Faith Sanctuary  ·  " counter(page);font-family:Georgia,serif;font-size:8pt;color:#0d1730}}
@page :first{margin:0;@top-center{content:none}@bottom-center{content:none}}
body{font-family:Georgia,"DejaVu Serif",serif;color:#0d1730;font-size:11.2pt;line-height:1.55}
section{page-break-before:always}section.cover{page-break-before:auto}
h1,h2,h3{font-weight:normal;page-break-after:avoid}
.cover{height:11in;background:#0d1730;color:#fffaf0;text-align:center;padding:0.6in}
.frame{border:2px solid #b88812;height:9.6in;padding:1.2in 0.5in 0}
.brand{letter-spacing:5px;color:#b88812;font-size:13pt}
.orn{color:#b88812;margin:22px 0;font-size:14pt;text-align:center}
.cover h1{font-size:34pt;line-height:1.2;margin:30px 0}
.sub{font-style:italic;font-size:15pt;color:#f3e3b5}
.cv{margin-top:1.1in;font-style:italic;font-size:12pt}.cv span,.verse span{display:block;color:#b88812;font-style:normal;font-size:9.5pt;margin-top:4px;letter-spacing:1px}
h2{color:#0d1730;font-size:20pt;border-bottom:1px solid #b88812;padding-bottom:6px}
.intro li{margin-bottom:7px}
.note,.decl{background:#f6ecd2;border-left:3px solid #b88812;padding:9px 13px;font-style:italic;margin-top:12px}
.divider{text-align:center;padding-top:2.6in}.divider h2{border:none;font-size:28pt;line-height:1.25}
.snum{letter-spacing:5px;color:#b88812;text-transform:uppercase;font-size:11pt}
.epi{font-style:italic;font-size:13pt;max-width:4.6in;margin:0 auto}
.prayer{page-break-inside:avoid;margin-bottom:26px}
.pn{color:#b88812;letter-spacing:3px;text-transform:uppercase;font-size:9pt}
h3{font-size:16pt;margin:3px 0 9px}
.verse{text-align:center;font-style:italic;padding:8px 18px;border-top:1px solid #e3cf98;border-bottom:1px solid #e3cf98;margin-bottom:10px}
p{text-align:justify;orphans:3;widows:3}
.day{page-break-inside:avoid;border:1px solid #d9c38a;padding:9px 12px;margin-bottom:12px;font-size:10pt}
.dh{font-size:12pt;color:#0d1730;border-bottom:1px solid #e3cf98;padding-bottom:4px;margin-bottom:5px}.dh span{float:right;color:#b88812;font-size:9.5pt}
.cell{margin:3px 0}.box{display:inline-block;width:10px;height:10px;border:1.3px solid #b88812;vertical-align:middle}
.lines{color:#6b6b6b;font-size:9pt;margin-top:5px}
.frame2{border:2px solid #b88812;padding:0.5in;text-align:center}.frame2 p{text-align:center}
.big{font-size:17pt;font-style:italic;color:#b88812}.ln{color:#888}
.bless{text-align:center;font-style:italic;font-size:14pt;line-height:1.8;margin:30px 0}.bless span{display:block;color:#b88812;font-size:10pt;font-style:normal}
.c{text-align:center}
'''
doc=f'<html><head><meta charset="utf-8"><title>Family & Loved Ones Blessing & Protection Prayer Pack</title><meta name="author" content="My Faith Sanctuary"><style>{css}</style></head><body>{"".join(parts)}</body></html>'
HTML(string=doc).write_pdf("public/media/ebooks/Family-Loved-Ones-Blessing-Prayer-Pack.pdf")
