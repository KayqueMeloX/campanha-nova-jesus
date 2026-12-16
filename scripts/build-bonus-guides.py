"""Builds the free bonus guides delivered with every Seed of Faith kit.

Run from the project root: python3 scripts/build-bonus-guides.py
Scripture quotations are from the King James Version (public domain).
"""
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer

OUT = "public/media/ebooks"
GOLD, INK, SOFT = HexColor("#9a7412"), HexColor("#2b200b"), HexColor("#6b5a33")
TITLE = ParagraphStyle("t", fontName="Times-Bold", fontSize=30, leading=36, alignment=TA_CENTER, textColor=GOLD)
SUB = ParagraphStyle("s", fontName="Times-Italic", fontSize=15, leading=21, alignment=TA_CENTER, textColor=SOFT)
H1 = ParagraphStyle("h1", fontName="Times-Bold", fontSize=20, leading=25, textColor=GOLD, spaceAfter=8)
H2 = ParagraphStyle("h2", fontName="Times-Bold", fontSize=15, leading=20, textColor=INK, spaceBefore=10, spaceAfter=3)
VERSE = ParagraphStyle("v", fontName="Times-Italic", fontSize=13, leading=18, textColor=SOFT, leftIndent=10, spaceAfter=4)
BODY = ParagraphStyle("b", fontName="Times-Roman", fontSize=13.5, leading=19.5, textColor=INK, spaceAfter=4)


def footer(canvas, doc):
    canvas.saveState()
    canvas.setFont("Times-Roman", 9)
    canvas.setFillColor(SOFT)
    canvas.drawCentredString(A4[0] / 2, 12 * mm, f"My Faith Sanctuary · page {doc.page}")
    canvas.restoreState()


def build(filename, title, subtitle, story):
    doc = SimpleDocTemplate(f"{OUT}/{filename}", pagesize=A4, title=title, author="My Faith Sanctuary",
                            leftMargin=22 * mm, rightMargin=22 * mm, topMargin=22 * mm, bottomMargin=22 * mm)
    cover = [Spacer(1, 80 * mm), Paragraph(title, TITLE), Spacer(1, 8 * mm), Paragraph(subtitle, SUB),
             Spacer(1, 14 * mm), Paragraph("✝", TITLE), PageBreak()]
    doc.build(cover + story, onFirstPage=footer, onLaterPages=footer)


NIGHTS = [
    ("When worry will not let you sleep", "Psalm 4:8", "I will both lay me down in peace, and sleep: for thou, Lord, only makest me dwell in safety.",
     "Father, I have carried today long enough. I place every unfinished thing in Your hands — the bills, the phone calls, the words I wish I had said. You are awake so that I can rest. Quiet my mind as You quieted the sea, and let me sleep in Your safety. Amen."),
    ("When you wake at 3 a.m.", "Psalm 121:3-4", "He that keepeth thee will not slumber. Behold, he that keepeth Israel shall neither slumber nor sleep.",
     "Lord, the house is dark and my thoughts are loud. Thank You that You have not left the room. I do not need to solve anything before morning. Keep watch over me, and let my breathing slow in Your presence. Amen."),
    ("When you are afraid for your family", "Psalm 91:11", "For he shall give his angels charge over thee, to keep thee in all thy ways.",
     "God of my household, I name each person I love before You now. Where I cannot go, You are already there. Guard their roads, their rooms and their hearts tonight, and let me trust You with the ones I cannot protect myself. Amen."),
    ("When money keeps you awake", "Matthew 6:26", "Behold the fowls of the air: for they sow not, neither do they reap... yet your heavenly Father feedeth them.",
     "Provider, You know every number I have been adding in my head. I refuse to let fear do my thinking tonight. Give me wisdom for tomorrow's decisions and a thankful heart for today's bread. Amen."),
    ("When grief feels heavier at night", "Psalm 34:18", "The Lord is nigh unto them that are of a broken heart.",
     "Lord, the quiet makes the missing louder. Sit with me in it. I do not ask You to hurry my sorrow, only to hold me inside it until morning comes. Amen."),
    ("When your body is in pain", "Psalm 41:3", "The Lord will strengthen him upon the bed of languishing.",
     "Healer, You know every place that aches. Ease what can be eased tonight and give me patience with what remains. Let rest reach the places medicine cannot. Amen."),
    ("When guilt replays the day", "1 John 1:9", "If we confess our sins, he is faithful and just to forgive us our sins.",
     "Merciful Father, I confess what I did and what I left undone. I receive Your forgiveness as a gift, not a wage. Tomorrow, show me one thing I can make right. Tonight, let me rest forgiven. Amen."),
    ("When you feel alone", "Deuteronomy 31:8", "He will be with thee, he will not fail thee, neither forsake thee: fear not.",
     "Lord, the bed feels wide and the night feels long. Remind me that being alone is not the same as being forsaken. Be near enough tonight that I notice. Amen."),
    ("When tomorrow frightens you", "Matthew 6:34", "Take therefore no thought for the morrow: for the morrow shall take thought for the things of itself.",
     "God of tomorrow, You are already standing in the day I dread. I give You the appointment, the conversation, the result. Give me only tonight's sleep and tomorrow's courage when tomorrow arrives. Amen."),
    ("When anger will not settle", "Ephesians 4:26", "Let not the sun go down upon your wrath.",
     "Lord, I am still holding what was done to me. I am not ready to feel differently, but I am willing to hand it over. Take the weight of it from my chest so that I may sleep, and teach me what to do with it in the daylight. Amen."),
    ("When a child or grandchild is far from God", "Luke 15:20", "But when he was yet a great way off, his father saw him, and had compassion.",
     "Father of the prodigal, You see the one I love while they are still far off. Keep the porch light of my heart on. Guard their steps tonight and let them remember the way home. Amen."),
    ("When you are weary of waiting", "Isaiah 40:31", "But they that wait upon the Lord shall renew their strength.",
     "Lord, I have prayed this prayer many nights. I bring it once more without bargaining. Renew my strength while I sleep, and help me wait with hope rather than fear. Amen."),
    ("When you want to end the day in thanks", "Psalm 92:1-2", "It is a good thing to give thanks unto the Lord... to shew forth thy faithfulness every night.",
     "Thank You, Father, for three good things today: (name them slowly). They were small and they were Yours. Let gratitude be the last thought I hold. Amen."),
    ("A blessing over your home before sleep", "Numbers 6:24-26", "The Lord bless thee, and keep thee: the Lord make his face shine upon thee... and give thee peace.",
     "Lord, bless every room of this home and every person under this roof. Keep our doors, quiet our fears, and give us Your peace until morning. Amen."),
]

DAYS = [
    ("Philippians 4:19", "My God shall supply all your need according to his riches in glory by Christ Jesus.", "God is my source. My job, my savings and my plans are channels, but He is the supply.", "Write down the one need that weighs on you most and pray over it by name."),
    ("Psalm 23:1", "The Lord is my shepherd; I shall not want.", "I am led, not abandoned. I will not make today's decisions out of panic.", "Before any purchase today, pause and ask: is this need or fear?"),
    ("Matthew 6:33", "Seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.", "I put God first, and I trust Him with what comes second.", "Give the first five minutes of your morning to prayer before opening your phone."),
    ("Proverbs 3:9", "Honour the Lord with thy substance, and with the firstfruits of all thine increase.", "What I have is entrusted to me. I honour God with how I use it.", "Decide one amount, however small, to give this week."),
    ("Deuteronomy 8:18", "Thou shalt remember the Lord thy God: for it is he that giveth thee power to get wealth.", "My ability to work and earn is a gift. I use it with gratitude.", "List three skills God has given you that could serve someone."),
    ("Proverbs 21:5", "The thoughts of the diligent tend only to plenteousness.", "I choose steady diligence over hurried shortcuts.", "Spend fifteen minutes writing down everything you owe and everything you earn."),
    ("Luke 16:10", "He that is faithful in that which is least is faithful also in much.", "I will be faithful with what is in my hand today.", "Take care of one small financial task you have been avoiding."),
    ("Psalm 37:25", "I have been young, and now am old; yet have I not seen the righteous forsaken, nor his seed begging bread.", "God has carried me this far. He has not changed.", "Recall one time God provided when you saw no way. Tell someone about it."),
    ("Romans 13:8", "Owe no man any thing, but to love one another.", "I walk toward freedom from debt one honest step at a time.", "Choose the smallest debt you have and plan one extra payment toward it."),
    ("Proverbs 22:7", "The borrower is servant to the lender.", "I will not add new burdens I cannot carry.", "Decide today not to borrow for anything that is not a true need this month."),
    ("2 Corinthians 9:8", "God is able to make all grace abound toward you; that ye, always having all sufficiency in all things, may abound to every good work.", "God gives me enough for myself and something to share.", "Do one generous act that costs time rather than money."),
    ("Hebrews 13:5", "Be content with such things as ye have: for he hath said, I will never leave thee, nor forsake thee.", "I am content today. Contentment is not giving up; it is trusting.", "Thank God aloud for five things you already own and use."),
    ("James 1:5", "If any of you lack wisdom, let him ask of God, that giveth to all men liberally.", "I ask for wisdom before I ask for money.", "Bring one pending decision to God and wait a full day before acting."),
    ("Proverbs 13:11", "He that gathereth by labour shall increase.", "I trust slow, honest growth.", "Set aside one small sum today, even a single dollar, as a beginning."),
    ("Malachi 3:10", "Prove me now herewith, saith the Lord of hosts, if I will not open you the windows of heaven.", "I give in trust, not to bargain with God.", "Pray over your giving and ask God to guide the amount, without pressure or fear."),
    ("Ecclesiastes 11:1", "Cast thy bread upon the waters: for thou shalt find it after many days.", "What I sow in kindness is never wasted.", "Encourage one person who is struggling, with a call or a note."),
    ("Psalm 112:5", "A good man sheweth favour, and lendeth: he will guide his affairs with discretion.", "I guide my affairs with discretion and a calm mind.", "Review one regular expense and decide whether it still serves you."),
    ("Proverbs 16:3", "Commit thy works unto the Lord, and thy thoughts shall be established.", "I commit my work to the Lord and my thoughts grow clear.", "Write one goal for the next thirty days and pray over it."),
    ("Isaiah 41:10", "Fear thou not; for I am with thee: be not dismayed; for I am thy God.", "Fear does not manage my household. God is with me.", "When a worry about money rises today, say this verse aloud once."),
    ("Galatians 6:9", "Let us not be weary in well doing: for in due season we shall reap, if we faint not.", "I keep doing what is right while I wait.", "Repeat the one good habit from this plan that helped you most."),
    ("Psalm 103:2", "Bless the Lord, O my soul, and forget not all his benefits.", "I remember what God has done, and I face tomorrow with thanks.", "Read back through your notes from these 21 days and thank God for each step."),
]

night = [Paragraph("How to use these prayers", H1),
         Paragraph("Keep this guide beside your bed. When the night feels long, choose the prayer that matches what you are carrying. Read the verse slowly, pray the words aloud or in a whisper, then follow the short bedtime routine on the last page.", BODY),
         Paragraph("You do not need to pray them in order. One prayer, prayed slowly, is enough for one night.", BODY), PageBreak()]
for i, (name, ref, verse, prayer) in enumerate(NIGHTS, 1):
    night.append(KeepTogether([Paragraph(f"Night prayer {i} · {name}", H2), Paragraph(f"{ref} — “{verse}”", VERSE), Paragraph(prayer, BODY), Spacer(1, 4 * mm)]))
night += [PageBreak(), Paragraph("A five-minute bedtime routine", H1)]
for step in ["1. Put your phone out of reach and dim the light.", "2. Breathe in slowly for four counts and out for six, five times.",
             "3. Read tonight's verse twice, the second time more slowly.", "4. Pray the prayer, adding the names and worries that are yours.",
             "5. Say: “Lord, I have done what I could today. The rest is Yours.”"]:
    night.append(Paragraph(step, BODY))
night.append(Paragraph("These prayers are for spiritual comfort. If sleeplessness, pain or low mood continue, please speak with your doctor as well.", VERSE))
build("Midnight-Peace-Prayers.pdf", "Midnight Peace Prayers", "14 night prayers for anxious and sleepless nights", night)

prov = [Paragraph("How to use this plan", H1),
        Paragraph("Each day takes about five minutes. Read the verse, speak the declaration aloud, and complete the small step. The steps are practical on purpose: faith and wise action walk together.", BODY),
        Paragraph("This plan offers biblical encouragement, not financial advice or a promise of income. If you miss a day, simply continue.", BODY), PageBreak()]
for i, (ref, verse, decl, step) in enumerate(DAYS, 1):
    prov.append(KeepTogether([Paragraph(f"Day {i} · {ref}", H2), Paragraph(f"“{verse}”", VERSE),
                              Paragraph(f"<b>Declaration:</b> {decl}", BODY), Paragraph(f"<b>Today's step:</b> {step}", BODY), Spacer(1, 4 * mm)]))
build("21-Day-Provision-Declarations.pdf", "21-Day Provision Declarations", "A daily verse, declaration and small step toward peace about provision", prov)
