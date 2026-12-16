"""Builds the Psalm 91 Divine Shield pack sold as the $17 order bump.

Run from the project root: python3 scripts/build-psalm91-pack.py
Output: public/media/ebooks/Psalm-91-Divine-Shield-Prayer-Pack.pdf
The text lives in scripts/deliverables/psalm-91 so wording can change without touching the layout.
Scripture quotations are from the King James Version (public domain).
The build fails when a prayer is missing, because the checkout promises 14 emergency prayers.
"""
from pypdf import PdfReader
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A5
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Flowable, Image, KeepTogether, PageBreak, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

SRC = "scripts/deliverables/psalm-91"
OUT = "public/media/ebooks/Psalm-91-Divine-Shield-Prayer-Pack.pdf"
BRAND = "My Faith Sanctuary"
DOC_TITLE = "Psalm 91 Divine Shield"
AUDIO_URL = "https://jesuscristoapp.com/psalm-91-audios"
PRAYER_COUNT = 14
NAVY, GOLD, INK, SOFT, RULE, CREAM = (HexColor(c) for c in ("#0d1730", "#9a7412", "#2b200b", "#6b5a33", "#cdb878", "#fbf4e2"))
W = A5[0] - 32 * mm

TITLE = ParagraphStyle("t", fontName="Times-Bold", fontSize=25, leading=30, alignment=TA_CENTER, textColor=GOLD)
SUB = ParagraphStyle("s", fontName="Times-Italic", fontSize=13.5, leading=19, alignment=TA_CENTER, textColor=SOFT)
KICKER = ParagraphStyle("k", fontName="Times-Roman", fontSize=10, leading=13, textColor=SOFT, spaceAfter=2)
H1 = ParagraphStyle("h1", fontName="Times-Bold", fontSize=19, leading=24, textColor=GOLD, spaceAfter=8)
H2 = ParagraphStyle("h2", fontName="Times-Bold", fontSize=13.5, leading=17, textColor=GOLD, spaceBefore=9, spaceAfter=3)
VERSE = ParagraphStyle("v", fontName="Times-Italic", fontSize=13, leading=18.5, textColor=INK, leftIndent=8, spaceAfter=3)
REF = ParagraphStyle("r", fontName="Times-Bold", fontSize=11, leading=14, textColor=SOFT, leftIndent=8, spaceAfter=9)
BODY = ParagraphStyle("b", fontName="Times-Roman", fontSize=12.5, leading=18, textColor=INK, spaceAfter=6)
WHEN = ParagraphStyle("w", fontName="Times-Italic", fontSize=12, leading=16.5, textColor=SOFT, spaceAfter=8)
BIG = ParagraphStyle("big", fontName="Times-BoldItalic", fontSize=14, leading=20, textColor=INK, alignment=TA_CENTER)
NOTE = ParagraphStyle("n", fontName="Times-Italic", fontSize=10, leading=14, textColor=SOFT)
PSALM = ParagraphStyle("ps", fontName="Times-Roman", fontSize=12.5, leading=18, textColor=INK, leftIndent=16, firstLineIndent=-16, spaceAfter=5)
CELL = ParagraphStyle("c", fontName="Times-Roman", fontSize=11, leading=14, textColor=INK)

PSALM_91 = [
    "He that dwelleth in the secret place of the most High shall abide under the shadow of the Almighty.",
    "I will say of the LORD, He is my refuge and my fortress: my God; in him will I trust.",
    "Surely he shall deliver thee from the snare of the fowler, and from the noisome pestilence.",
    "He shall cover thee with his feathers, and under his wings shalt thou trust: his truth shall be thy shield and buckler.",
    "Thou shalt not be afraid for the terror by night; nor for the arrow that flieth by day;",
    "Nor for the pestilence that walketh in darkness; nor for the destruction that wasteth at noonday.",
    "A thousand shall fall at thy side, and ten thousand at thy right hand; but it shall not come nigh thee.",
    "Only with thine eyes shalt thou behold and see the reward of the wicked.",
    "Because thou hast made the LORD, which is my refuge, even the most High, thy habitation;",
    "There shall no evil befall thee, neither shall any plague come nigh thy dwelling.",
    "For he shall give his angels charge over thee, to keep thee in all thy ways.",
    "They shall bear thee up in their hands, lest thou dash thy foot against a stone.",
    "Thou shalt tread upon the lion and adder: the young lion and the dragon shalt thou trample under feet.",
    "Because he hath set his love upon me, therefore will I deliver him: I will set him on high, because he hath known my name.",
    "He shall call upon me, and I will answer him: I will be with him in trouble; I will deliver him, and honour him.",
    "With long life will I satisfy him, and shew him my salvation.",
]
WALK_VERSES = [(1, 2), (3, 4), (5, 6), (7, 8), (9, 10), (11, 12), (13, 13), (14, 16)]
NAMES = [
    ("The Most High", "El Elyon", "the secret place of the most High",
     "This name means that no one and nothing is above Him. Whatever stands over you today, whether a diagnosis, a debt or a person with power over your situation, there is One who is higher still.",
     "Most High God, You are above everything that is above me."),
    ("The Almighty", "El Shaddai", "the shadow of the Almighty",
     "This is the name by which God made Himself known to Abraham when Abraham had no strength left of his own. It speaks of the God who is more than enough, who supplies and sustains when our own resources have run out.",
     "Almighty God, where I am not enough, You are more than enough."),
    ("The LORD", "Yahweh", "I will say of the LORD",
     "Where your Bible prints LORD in capital letters, it is the personal, covenant name of God, the name He gave to Moses: I AM. It is the name of the God who makes promises and keeps them, from one generation to the next.",
     "LORD, You keep Your word. You have never broken a promise, and You will not begin with me."),
    ("My God", "Elohim", "my God; in him will I trust",
     "This is the name of the Creator in the first verse of the Bible. But notice the small word in front of it: my. The God who made the heavens and the earth allows you to call Him your own.",
     "You are not only God. You are my God, and in You will I trust."),
]
PROTOCOL = [
    ("Minute one: Stop and breathe", "Wherever you are, stop. If you can, sit down. Breathe in slowly through your nose to a count of four and out through your mouth to a count of six. Do it five times. As you breathe out, say quietly: <i>\"Lord, You are here.\"</i> You are not trying to feel anything yet. You are only turning toward Him."),
    ("Minute two: Speak the Word", "Say these three lines aloud, slowly, twice. If you cannot speak aloud, move your lips.<br/><br/><b>\"I will say of the LORD, He is my refuge and my fortress: my God; in him will I trust.\"</b><br/><br/><b>\"God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.\"</b><br/><br/><b>\"What time I am afraid, I will trust in thee.\"</b>"),
    ("Minute three: Hand it over", "Now tell God in one sentence exactly what you are afraid of. Name it plainly. Then say: <i>\"Father, I give this to You. I cannot carry it, and You have not asked me to. Cover me with Your feathers. I trust You with the next hour. In the name of Jesus, Amen.\"</i><br/><br/>Then do the next ordinary thing in front of you: drink a glass of water, open a window, call someone. Peace often arrives while we are walking, not while we are waiting."),
]
ROOMS = [
    ("At the front door", "Lord, preserve our going out and our coming in. Let everyone who enters here enter in peace, and let nothing harmful cross this threshold."),
    ("In the living room", "Let this be a room of kind words and laughter. Guard what we watch and what we listen to here. Let every conversation in this room build up and not tear down."),
    ("In the kitchen", "Thank You for daily bread. Bless every meal prepared here, and let no one in this house lack what they need. Make this table a place where we are glad to gather."),
    ("In your bedroom", "Let this be a room of rest. I will both lay me down in peace, and sleep. Keep every fear and every troubling dream from this bed."),
    ("In the children's or guest room", "Give Your angels charge over everyone who sleeps here. Let them be taught of the LORD, and let their peace be great."),
    ("At the windows", "Let Your light fill this house. What is outside these walls cannot overcome the One who lives within them."),
    ("Where you pay the bills", "You are our Provider. Give us wisdom over every decision made at this desk, and freedom from the fear of lack."),
    ("Standing in the middle of your home", "There shall no evil befall us, neither shall any plague come nigh our dwelling. As for me and my house, we will serve the LORD."),
]
PLAN = [
    "Read Psalm 91 aloud. Pray Prayer 1.", "Read \"The secret place\". Pray Prayer 2 tonight.", "Learn verse 2 by heart. Pray Prayer 4 over your home.",
    "Read \"Under His wings\". Pray Prayer 5 for your family.", "Do the Room-by-Room Blessing.", "Read \"Night and noonday\". Pray Prayer 11.",
    "Rest day: listen to the audio companion.", "Read the Four Names of God. Pray Prayer 8.", "Read \"Thy habitation\". Pray Prayer 6.",
    "Practise the 3-Minute Protocol once, calmly.", "Read \"Angels given charge\". Pray Prayer 9.", "Read \"Tread and trample\". Pray Prayer 13.",
    "Read \"God Himself speaks\". Pray Prayer 10.", "Read Psalm 91 aloud again. Pray Prayer 14 and fill in Answered Prayers.",
]
POCKET = [
    ("Psalm 91:2", "I will say of the LORD, He is my refuge and my fortress: my God; in him will I trust."),
    ("Psalm 56:3", "What time I am afraid, I will trust in thee."),
    ("2 Timothy 1:7", "For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind."),
    ("Psalm 46:1", "God is our refuge and strength, a very present help in trouble."),
    ("Isaiah 41:10", "Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee; yea, I will uphold thee with the right hand of my righteousness."),
    ("Psalm 27:1", "The LORD is my light and my salvation; whom shall I fear? the LORD is the strength of my life; of whom shall I be afraid?"),
    ("Proverbs 18:10", "The name of the LORD is a strong tower: the righteous runneth into it, and is safe."),
    ("Psalm 91:11", "For he shall give his angels charge over thee, to keep thee in all thy ways."),
]


class Lines(Flowable):
    """Ruled lines for handwritten notes."""

    def __init__(self, count, gap=9 * mm):
        super().__init__()
        self.count, self.gap = count, gap

    def wrap(self, width, _height):
        self.width = width
        return width, self.count * self.gap

    def draw(self):
        self.canv.setStrokeColor(RULE)
        self.canv.setLineWidth(0.5)
        for i in range(self.count):
            y = self.count * self.gap - (i + 1) * self.gap + 1
            self.canv.line(0, y, self.width, y)


class Mark(Flowable):
    """Records the page a section starts on and adds it to the PDF outline."""

    def __init__(self, key, label, pages):
        super().__init__()
        self.key, self.label, self.pages = key, label, pages

    def wrap(self, _w, _h):
        return 0, 0

    def draw(self):
        self.pages[self.key] = self.canv.getPageNumber()
        self.canv.bookmarkPage(self.key)
        self.canv.addOutlineEntry(self.label, self.key, 0, 0)


def read_prayers():
    blocks = open(f"{SRC}/prayers.txt", encoding="utf-8").read().split("\n---\n")
    out = []
    for n, block in enumerate(blocks, 1):
        item = {}
        for line in block.strip().splitlines():
            key, _, value = line.partition(": ")
            item[key.strip()] = value.strip()
        missing = [k for k in ("TITLE", "WHEN", "REF", "VERSE", "PRAYER", "DECLARE", "STEP") if not item.get(k)]
        if missing:
            raise SystemExit(f"Prayer {n} is missing {missing}")
        out.append(item)
    if len(out) != PRAYER_COUNT:
        raise SystemExit(f"Expected {PRAYER_COUNT} prayers, found {len(out)}")
    return out


def rows(name, fields):
    out = []
    for n, line in enumerate(open(f"{SRC}/{name}", encoding="utf-8"), 1):
        if not line.strip():
            continue
        parts = [p.strip() for p in line.split(" | ")]
        if len(parts) != fields or not all(parts):
            raise SystemExit(f"Bad line {n} in {name}: expected {fields} fields, found {len(parts)}")
        out.append(parts)
    return out


def box(text, style=BIG):
    t = Table([[Paragraph(text, style)]], colWidths=[W])
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, -1), CREAM), ("BOX", (0, 0), (-1, -1), 0.8, GOLD),
                           ("LEFTPADDING", (0, 0), (-1, -1), 10), ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                           ("TOPPADDING", (0, 0), (-1, -1), 9), ("BOTTOMPADDING", (0, 0), (-1, -1), 10)]))
    return t


def part(number, title, subtitle):
    return [Spacer(1, 52 * mm), Paragraph(f"PART {number}", ParagraphStyle("pk", parent=SUB, fontName="Times-Roman", fontSize=11)),
            Spacer(1, 4 * mm), Paragraph(title, TITLE), Spacer(1, 6 * mm), Paragraph(subtitle, SUB), PageBreak()]


def page_decor(canvas, doc):
    canvas.saveState()
    if doc.page == 1:
        canvas.setFillColor(NAVY)
        canvas.rect(0, 0, A5[0], A5[1], stroke=0, fill=1)
    else:
        canvas.setFont("Times-Roman", 8.5)
        canvas.setFillColor(SOFT)
        canvas.drawCentredString(A5[0] / 2, 9 * mm, f"{BRAND} · {DOC_TITLE} · {doc.page}")
    canvas.restoreState()


def story(pages):
    prayers, walk, nights = read_prayers(), rows("walk.txt", 4), rows("nights.txt", 4)
    if len(walk) != len(WALK_VERSES) or len(nights) != 7:
        raise SystemExit("walk.txt needs 8 rows and nights.txt needs 7")
    white = ParagraphStyle("cw", parent=SUB, textColor=HexColor("#e9d9a6"))
    s = [Spacer(1, 6 * mm), Image(f"{SRC}/cover.jpg", width=112 * mm, height=112 * mm), Spacer(1, 9 * mm),
         Paragraph("14 Emergency Prayers, a Verse-by-Verse Study<br/>and Bedtime Declarations", white), Spacer(1, 7 * mm),
         Paragraph(BRAND, ParagraphStyle("cb", parent=white, fontName="Times-Bold", fontSize=12)), PageBreak()]

    s += [Paragraph("A word before you begin", H1),
          Paragraph("Dear friend,", BODY),
          Paragraph("For three thousand years, God's people have turned to one psalm above all others in the hour of fear. Soldiers have carried it into battle. Mothers have whispered it over sleeping children. The sick have asked for it to be read at their bedside. It is Psalm 91.", BODY),
          Paragraph("This pack was prepared for the moments when you do not have the strength to search for words: the sudden fear, the sleepless night, the telephone call you were dreading. In those moments you should not have to turn pages. You should be able to open, find and pray.", BODY),
          Paragraph("So everything here is arranged for speed. The next page shows you where to turn in ten seconds. Each prayer fits on a page or two, in large type, and ends with words to speak aloud and one small step to take.", BODY),
          Paragraph("And when the emergency has passed, the rest of the guide is here to help you build something more lasting: a life lived, as the psalm says, in the secret place of the Most High.", BODY),
          Paragraph("You are not alone, and you are not unprotected.", BIG), PageBreak()]

    finder = [[Paragraph("<b>If this is happening…</b>", CELL), Paragraph("<b>Prayer</b>", CELL), Paragraph("<b>Page</b>", CELL)]]
    for i, p in enumerate(prayers, 1):
        finder.append([Paragraph(f'<a href="#prayer{i}" color="#2b200b">{p["TITLE"]}</a>', CELL), Paragraph(str(i), CELL), Paragraph(str(pages.get(f"prayer{i}", "")), CELL)])
    ft = Table(finder, colWidths=[W - 32 * mm, 16 * mm, 16 * mm])
    ft.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.4, RULE), ("BACKGROUND", (0, 0), (-1, 0), CREAM),
                            ("TOPPADDING", (0, 0), (-1, -1), 4.2), ("BOTTOMPADDING", (0, 0), (-1, -1), 4.2), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    s += [Mark("finder", "Find your prayer in 10 seconds", pages), Paragraph("Find your prayer in 10 seconds", H1),
          Paragraph("Tap a line on your phone or tablet to go straight to that prayer.", NOTE), Spacer(1, 3 * mm), ft, Spacer(1, 4 * mm),
          Paragraph(f'<b>No time at all?</b> Go to the <a href="#protocol" color="#9a7412"><u>3-Minute Emergency Protocol</u></a> on page {pages.get("protocol", "")}.', BODY), PageBreak()]

    s += [Paragraph("How to use this pack", H1),
          Paragraph("<b>In an emergency.</b> Use the finder on the previous page, turn to the prayer and pray it aloud. Aloud matters: the psalm itself begins, \"I will say of the LORD.\" If you cannot speak aloud, whisper.", BODY),
          Paragraph("<b>Every night.</b> Part Five gives you seven short bedtime declarations, one for each night of the week. They are also recorded for you in the audio companion, so that you can close your eyes and simply listen.", BODY),
          Paragraph("<b>Over fourteen days.</b> If you would like to go deeper, follow the 14-Day Shield Plan near the back. It takes about ten minutes a day and leads you through the whole guide.", BODY),
          Paragraph("<b>For your household.</b> The Room-by-Room Blessing and the Family Shield page help you to pray Psalm 91 over your home and over each person you love, by name.", BODY),
          Paragraph("<b>Keep a record.</b> Write the date beside the prayers you pray, and use the Answered Prayers pages. On a difficult day, your own handwriting will remind you how faithful God has been.", BODY),
          Paragraph("You may print this guide, read it on your phone or keep it on a tablet by your bed. It is yours to keep.", BODY),
          Spacer(1, 3 * mm),
          Paragraph("This guide offers biblical encouragement and prayer. It is not medical, psychological, legal or financial advice, and it makes no promise of specific results. If you are unwell or in danger, please contact your doctor or your local emergency services.", NOTE), PageBreak()]

    s += part("ONE", "Psalm 91", "The complete psalm, to read aloud")
    s += [Mark("psalm", "Psalm 91 (complete)", pages), Paragraph("Psalm 91", H1), Paragraph("King James Version", KICKER), Spacer(1, 2 * mm)]
    s += [Paragraph(f"<font color='#9a7412'><b>{i}</b></font>&nbsp;&nbsp;{v}", PSALM) for i, v in enumerate(PSALM_91, 1)]
    s += [PageBreak(), Paragraph("Make it personal", H1),
          Paragraph("One of the oldest ways to pray this psalm is to put yourself inside it. Read the lines below aloud, slowly. Where you see a blank line, say your own name or the name of someone you love.", BODY),
          box("I dwell in the secret place of the Most High, and I abide under the shadow of the Almighty.<br/><br/>He is my refuge and my fortress: my God; in Him will I trust.<br/><br/>He covers ________ with His feathers, and under His wings ________ is safe.<br/><br/>I will not be afraid of the terror by night, nor of the arrow that flies by day.<br/><br/>No evil shall befall ________, and no plague shall come near our dwelling.<br/><br/>He gives His angels charge over ________, to keep us in all our ways.", ParagraphStyle("pb", parent=BIG, fontSize=12.5, leading=17.5)),
          PageBreak()]

    s += part("TWO", "Walking Through the Psalm", "Eight short reflections, verse by verse")
    for (first, last), (label, heading, text, pray) in zip(WALK_VERSES, walk):
        s += [Mark(f"walk{first}", f"{label}: {heading}", pages), Paragraph(f"PSALM 91 · {label.upper()}", KICKER), Paragraph(heading, H1)]
        s += [Paragraph(f"<font color='#9a7412'><b>{i}</b></font>&nbsp;{PSALM_91[i - 1]}", VERSE) for i in range(first, last + 1)]
        s += [Spacer(1, 3 * mm), Paragraph(text, BODY), Paragraph("Pray it back", H2), Paragraph(pray, VERSE), Spacer(1, 3 * mm), Paragraph("What is God saying to me in these verses?", NOTE), Lines(3 if last - first > 1 else 4), PageBreak()]

    s += part("THREE", "The Four Names of God", "Whom you are calling upon in Psalm 91")
    s += [Mark("names", "The Four Names of God", pages), Paragraph("Four names in two verses", H1),
          Paragraph("In its first two verses, Psalm 91 calls God by four different names. This is not repetition. Each name shows a different side of the One who protects you, and each one gives you something to hold on to when you pray.", BODY)]
    for english, hebrew, phrase, text, line in NAMES:
        s.append(KeepTogether([Paragraph(f"{english} <font color='#6b5a33' size='11'><i>({hebrew})</i></font>", H2),
                               Paragraph(f"\"…{phrase}…\"", NOTE), Spacer(1, 1.5 * mm), Paragraph(text, BODY), Paragraph(f"<b>Pray:</b> <i>{line}</i>", BODY)]))
    s.append(PageBreak())

    s += part("FOUR", "The 14 Emergency Prayers", "Open, find and pray")
    for i, p in enumerate(prayers, 1):
        s += [Mark(f"prayer{i}", f"Prayer {i}: {p['TITLE']}", pages), Paragraph(f"EMERGENCY PRAYER {i} OF {PRAYER_COUNT}", KICKER), Paragraph(p["TITLE"], H1),
              Paragraph(f"<b>Pray this when:</b> {p['WHEN']}", WHEN), Paragraph(p["VERSE"], VERSE), Paragraph(p["REF"], REF)]
        s += [Paragraph(para.strip(), BODY) for para in p["PRAYER"].split("||")]
        s += [Spacer(1, 2 * mm), KeepTogether([Paragraph("Say this aloud", H2), box(p["DECLARE"])]),
              KeepTogether([Paragraph("One small step", H2), Paragraph(p["STEP"], BODY)]),
              KeepTogether([Spacer(1, 2 * mm), Paragraph("Date prayed, and what happened:", NOTE), Lines(3)]), PageBreak()]

    s += [Mark("protocol", "The 3-Minute Emergency Protocol", pages), Paragraph("FOR THE WORST MOMENTS", KICKER), Paragraph("The 3-Minute Emergency Protocol", H1),
          Paragraph("Use this when fear or panic is so strong that you cannot read a full prayer. It takes three minutes and needs nothing but your breath and your voice.", BODY)]
    for heading, text in PROTOCOL:
        s.append(KeepTogether([Paragraph(heading, H2), Paragraph(text, BODY)]))
    s += [Spacer(1, 2 * mm), Paragraph("If you believe you are having a medical emergency, call your local emergency number first. Pray while you wait.", NOTE), PageBreak()]

    s += part("FIVE", "Seven Bedtime Declarations", "One for each night of the week")
    s += [Mark("nights", "Seven Bedtime Declarations", pages), Paragraph("How to end the day", H1),
          Paragraph("The last thoughts of the day often decide how we sleep. These declarations take less than a minute each. Read the verse, then speak the declaration aloud, slowly, as the final words of your day. After seven nights, begin again.", BODY),
          Paragraph(f"You can also listen: the bedtime declarations are recorded for you at <a href='{AUDIO_URL}' color='#9a7412'><u>jesuscristoapp.com/psalm-91-audios</u></a>.", BODY), PageBreak()]
    for n in range(0, 7, 2):
        for title, ref, verse, text in nights[n:n + 2]:
            s.append(KeepTogether([Paragraph(title, H2), Paragraph(verse, VERSE), Paragraph(ref, REF), box(text, ParagraphStyle("nb", parent=BIG, fontSize=12.5, leading=17.5)), Spacer(1, 5 * mm)]))
        s.append(PageBreak())

    s += part("SIX", "A Shield Over Your Household", "Your home and your family, by name")
    s += [Mark("rooms", "Room-by-Room Blessing", pages), Paragraph("The Room-by-Room Blessing", H1),
          Paragraph("Walk through your home and pray in each place. It takes about ten minutes. Many families do this together once a year, or whenever they move house.", BODY)]
    for room, text in ROOMS:
        s.append(KeepTogether([Paragraph(room, H2), Paragraph(text, BODY)]))
    s += [PageBreak(), Mark("family", "The Family Shield", pages), Paragraph("The Family Shield", H1),
          Paragraph("Write the name of each person you are placing under God's protection. Beside it, write what you are asking for. Then pray over the whole page:", BODY),
          box("Father, give Your angels charge over each one named here, to keep them in all their ways."), Spacer(1, 4 * mm)]
    fam = Table([[Paragraph("<b>Name</b>", CELL), Paragraph("<b>What I am asking God for</b>", CELL)]] + [["", ""] for _ in range(10)], colWidths=[W * 0.36, W * 0.64], rowHeights=[8 * mm] + [10.5 * mm] * 10)
    fam.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.4, RULE), ("BACKGROUND", (0, 0), (-1, 0), CREAM), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
    s += [fam, PageBreak()]

    plan = [[Paragraph("<b>Day</b>", CELL), Paragraph("<b>Today</b>", CELL), Paragraph("<b>Done</b>", CELL)]] + [[Paragraph(str(i), CELL), Paragraph(t, CELL), ""] for i, t in enumerate(PLAN, 1)]
    pt = Table(plan, colWidths=[12 * mm, W - 28 * mm, 16 * mm])
    pt.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.4, RULE), ("BACKGROUND", (0, 0), (-1, 0), CREAM), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                            ("TOPPADDING", (0, 0), (-1, -1), 4.5), ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5)]))
    s += [Mark("plan", "The 14-Day Shield Plan", pages), Paragraph("The 14-Day Shield Plan", H1),
          Paragraph("Ten minutes a day. Tick each day as you complete it. If you miss a day, simply carry on.", BODY), pt, PageBreak()]

    s += [Mark("pocket", "Verses to carry with you", pages), Paragraph("Verses to carry with you", H1),
          Paragraph("Eight short promises to learn by heart. Copy one on to a card and keep it in your purse, your wallet or your car.", BODY)]
    for ref, verse in POCKET:
        s.append(KeepTogether([Paragraph(verse, VERSE), Paragraph(ref, REF)]))
    s += [Spacer(1, 4 * mm), Paragraph("A promise God has given me personally", H2), Paragraph("Write here the verse that has meant most to you, with the date.", NOTE), Spacer(1, 2 * mm), Lines(6), PageBreak()]

    for n in (1, 2):
        s += [Mark(f"answered{n}", "Answered Prayers", pages) if n == 1 else Spacer(1, 0), Paragraph("Answered Prayers", H1),
              Paragraph("Date, what I asked, and what God did." if n == 1 else "\"He shall call upon me, and I will answer him.\" Psalm 91:15", NOTE), Spacer(1, 4 * mm), Lines(15), PageBreak()]

    s += [Mark("audio", "Your audio companion", pages), Paragraph("Your audio companion", H1),
          Paragraph("Your pack includes three guided recordings. You can play them on the page below or download them to your phone, with no login.", BODY),
          Paragraph("<b>1. Psalm 91 Spoken Over You</b><br/>The whole psalm, read slowly and prayed over your life and your household.", BODY),
          Paragraph("<b>2. Bedtime Declarations of Peace</b><br/>The seven night declarations from Part Five, to listen to with your eyes closed.", BODY),
          Paragraph("<b>3. The 3-Minute Emergency Prayer</b><br/>A voice to pray with you when fear arrives and you cannot find words.", BODY),
          box(f"<a href='{AUDIO_URL}' color='#9a7412'>jesuscristoapp.com/psalm-91-audios</a>"), Spacer(1, 4 * mm),
          Paragraph("A closing blessing", H1),
          Paragraph("The LORD bless thee, and keep thee: The LORD make his face shine upon thee, and be gracious unto thee: The LORD lift up his countenance upon thee, and give thee peace.", VERSE),
          Paragraph("Numbers 6:24-26", REF),
          Paragraph("Need help with your order? Visit jesuscristoapp.com/support and we will answer you personally.", NOTE)]
    return s


def build():
    pages = {}
    for _ in range(2):  # the second pass prints the page numbers found by the first
        doc = SimpleDocTemplate(OUT, pagesize=A5, title=f"{DOC_TITLE} & Emergency Warfare Prayer Pack", author=BRAND,
                                leftMargin=16 * mm, rightMargin=16 * mm, topMargin=15 * mm, bottomMargin=17 * mm)
        doc.build(story(pages), onFirstPage=page_decor, onLaterPages=page_decor)
    total = len(PdfReader(OUT).pages)
    print(f"{OUT}: {total} pages; prayers on pages {[pages[f'prayer{i}'] for i in range(1, PRAYER_COUNT + 1)]}")


if __name__ == "__main__":
    build()
