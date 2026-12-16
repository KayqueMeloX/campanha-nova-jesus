"""Builds the deliverables promised on the offer page from scripts/deliverables/*.

Run from the project root: python3 scripts/build-offer-deliverables.py
Outputs in public/media/ebooks:
  - Faith-and-Abundance-Blueprint.pdf  (every kit; 10 areas x 7 days, three pages a day)
  - Family-Reflection-Guide.pdf        ($77 kit and above; 12 family gatherings)
  - Family-Devotional-Collection.pdf   ($100 kit; 24 family devotionals)
Scripture quotations are from the King James Version (public domain).
The text lives in scripts/deliverables so wording can change without touching the layout.
"""
import glob

from pypdf import PdfReader
from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A5
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Flowable, PageBreak, Paragraph, SimpleDocTemplate, Spacer

SRC = "scripts/deliverables"
OUT = "public/media/ebooks"
BRAND = "My Faith Sanctuary"
GOLD, INK, SOFT, RULE = HexColor("#9a7412"), HexColor("#2b200b"), HexColor("#6b5a33"), HexColor("#cdb878")
TITLE = ParagraphStyle("t", fontName="Times-Bold", fontSize=26, leading=31, alignment=TA_CENTER, textColor=GOLD)
SUB = ParagraphStyle("s", fontName="Times-Italic", fontSize=13.5, leading=19, alignment=TA_CENTER, textColor=SOFT)
KICKER = ParagraphStyle("k", fontName="Times-Roman", fontSize=10.5, leading=14, textColor=SOFT, spaceAfter=2)
H1 = ParagraphStyle("h1", fontName="Times-Bold", fontSize=19, leading=24, textColor=GOLD, spaceAfter=8)
H2 = ParagraphStyle("h2", fontName="Times-Bold", fontSize=14, leading=18, textColor=GOLD, spaceBefore=10, spaceAfter=4)
VERSE = ParagraphStyle("v", fontName="Times-Italic", fontSize=13.5, leading=19, textColor=INK, leftIndent=8, spaceAfter=3)
REF = ParagraphStyle("r", fontName="Times-Bold", fontSize=11.5, leading=15, textColor=SOFT, leftIndent=8, spaceAfter=10)
BODY = ParagraphStyle("b", fontName="Times-Roman", fontSize=13, leading=19, textColor=INK, spaceAfter=6)
BIG = ParagraphStyle("big", fontName="Times-BoldItalic", fontSize=15, leading=21, textColor=INK, alignment=TA_CENTER, spaceBefore=6, spaceAfter=6)
NOTE = ParagraphStyle("n", fontName="Times-Italic", fontSize=10.5, leading=14.5, textColor=SOFT)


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


def rows(path, fields):
    out = []
    for n, line in enumerate(open(path, encoding="utf-8"), 1):
        if not line.strip():
            continue
        parts = [p.strip() for p in line.split(" | ")]
        if len(parts) != fields or not all(parts):
            raise SystemExit(f"Bad line {n} in {path}: expected {fields} fields, found {len(parts)}")
        out.append(parts)
    return out


def footer(canvas, doc):
    if doc.page == 1:
        return
    canvas.saveState()
    canvas.setFont("Times-Roman", 8.5)
    canvas.setFillColor(SOFT)
    canvas.drawCentredString(A5[0] / 2, 9 * mm, f"{BRAND} · {doc.title} · {doc.page}")
    canvas.restoreState()


def build(filename, title, subtitle, story):
    doc = SimpleDocTemplate(f"{OUT}/{filename}", pagesize=A5, title=title, author=BRAND,
                            leftMargin=16 * mm, rightMargin=16 * mm, topMargin=16 * mm, bottomMargin=17 * mm)
    cover = [Spacer(1, 48 * mm), Paragraph(title, TITLE), Spacer(1, 7 * mm), Paragraph(subtitle, SUB),
             Spacer(1, 12 * mm), Paragraph("✝", TITLE), Spacer(1, 30 * mm), Paragraph(BRAND, SUB), PageBreak()]
    doc.build(cover + story, onFirstPage=footer, onLaterPages=footer)
    pages = len(PdfReader(f"{OUT}/{filename}").pages)
    print(f"{filename}: {pages} pages")
    return pages


# title, subtitle, opening words, three journal prompts
CHAPTERS = [
    ("Your Future", "Trusting God with the road ahead",
     "Many of us carry a quiet fear about what is coming: our later years, our health, the people we love. This first week sets the foundation for everything that follows. Before we ask God for anything, we settle one matter: our future is in His hands, and His thoughts toward us are peace.",
     ["What about the future worries me most right now?", "Where have I seen God guide my steps before?", "What is one thing I can entrust to Him today?"]),
    ("Faith", "Believing God when you cannot yet see",
     "Faith is not a feeling to be worked up. It is confidence in the character of God, and it grows the way anything living grows: by being fed and used. This week we look at what faith is, how it comes, and what to do on the days when it feels small.",
     ["Where is my faith being tested at the moment?", "What promise of God do I find hardest to believe?", "What would I do differently today if I were sure He is faithful?"]),
    ("Your Home", "A place of peace, blessed and founded on the rock",
     "Home is where we are most ourselves, for better and for worse. Whether you live in the house you dreamed of or in the one you have for now, Scripture has much to say about what makes a dwelling blessed. This week we invite God into the rooms where our real life happens.",
     ["What do I want people to feel when they enter my home?", "What needs to change in the atmosphere of my household?", "What about my home am I thankful for today?"]),
    ("The Road Ahead", "Guidance, protection and courage for every journey",
     "Life is full of roads: the daily drive, the trip to see family, and the larger journeys of decision and change. This week is about God's presence on the way. He promises to guide, to go before and to bring us home.",
     ["What decision or journey lies in front of me?", "When did I last sense God saying, This is the way?", "What step have I been postponing out of fear?"]),
    ("Your Family", "Praying for the people you love most",
     "No subject fills our prayers more than family. We carry children, grandchildren, spouses, brothers and sisters in our hearts every day. This week we bring them to God by name, and we let Him work on our own hearts toward them as well.",
     ["Who in my family most needs prayer this week?", "Is there someone I need to forgive or to call?", "What blessing do I long to see in the next generation?"]),
    ("Health and Strength", "Restoration for body, mind and soul",
     "Our bodies remind us daily that we are not as strong as we once were. Scripture speaks tenderly to the weary and the sick. This week we pray for healing and for strength, and we learn to rest. These pages offer spiritual encouragement and are not a substitute for the care of your doctor.",
     ["How am I truly feeling, in body and in spirit?", "What burden am I carrying that is wearing me down?", "What is one kind thing I can do for my health today?"]),
    ("Provision", "The Shepherd who supplies every need",
     "Worry about money can steal the peace of any household. The Bible does not promise riches, and neither does this guide. It promises a Provider. This week we bring our real needs to God, seek Him first and learn to recognise how He has already supplied.",
     ["What need am I most anxious about?", "How has God provided for me in the past?", "What would it look like to seek Him first this week?"]),
    ("Favour and Open Doors", "Walking in the blessing God places on His own",
     "Favour is the kindness of God that goes with His people into every place they enter. It is not luck, and it is not earned by impressing others. This week we ask God to establish the work of our hands and to open the doors that He intends for us.",
     ["Where do I need God's favour at the moment?", "Which door might God be opening that I have hesitated to enter?", "How can I show mercy and truth to someone today?"]),
    ("Breaking Free", "Leaving fear, guilt and the past behind",
     "Many believers are forgiven and yet not free. Old fears, old regrets and old labels still hold them. This week we bring those things to Christ, who promised that those He sets free are free indeed.",
     ["What from my past still has a hold on me?", "What fear most often makes my decisions?", "What would freedom in this area look like?"]),
    ("Multiplication", "Sowing, stewardship and a generous life",
     "God is a multiplier. In His hands a few loaves feed thousands and a small seed becomes a harvest. This final week is about our part: to sow generously, to be faithful with little and never to despise a small beginning.",
     ["Where is God asking me to sow more generously?", "What small thing in my hands am I tempted to despise?", "Which declaration from this guide will I carry forward?"]),
]


def blueprint():
    files = sorted(glob.glob(f"{SRC}/blueprint/*.txt"))
    if len(files) != len(CHAPTERS):
        raise SystemExit(f"Expected {len(CHAPTERS)} chapter files, found {len(files)}")
    total = len(CHAPTERS) * 7
    s = [Paragraph("Welcome", H1),
         Paragraph("This guide was prepared to walk with you for seventy days through ten areas of life: your future, your faith, your home, your journeys, your family, your health, your provision, God's favour, your freedom and a fruitful, generous life.", BODY),
         Paragraph("Every day gives you a passage of Scripture, a short reflection, a prayer, a declaration to speak aloud and one small step to take. A page for your own notes follows each day.", BODY),
         Paragraph("Nothing here is a formula. Prayer is a conversation with a Father who loves you. Come honestly, come daily, and let His Word do its work.", BODY),
         Paragraph("May the Lord bless you and keep you as you begin.", BIG), PageBreak(),
         Paragraph("How to use this guide", H1),
         Paragraph("<b>1. Choose a time.</b> Ten quiet minutes each morning or evening are enough.", BODY),
         Paragraph("<b>2. Read the Scripture twice.</b> The second time, read it slowly and aloud.", BODY),
         Paragraph("<b>3. Pray the prayer</b> and add the names and needs that are yours.", BODY),
         Paragraph("<b>4. Speak the declaration aloud.</b> Repeat it during the day when you need it.", BODY),
         Paragraph("<b>5. Take the step.</b> Faith and action walk together.", BODY),
         Paragraph("<b>6. Write.</b> Use the notes page to record what you sense and what God does.", BODY),
         Paragraph("You may follow the chapters in order or turn first to the area where your need is greatest. If you miss a day, simply continue.", BODY),
         Paragraph("This guide offers biblical encouragement. It is not medical, legal or financial advice and makes no promise of specific results.", NOTE), PageBreak(),
         Paragraph("The ten areas", H1)]
    for i, (title, sub, _, _) in enumerate(CHAPTERS, 1):
        s.append(Paragraph(f"<b>Week {i} · {title}</b><br/><font color='#6b5a33'><i>{sub}</i></font>", BODY))
    s.append(PageBreak())
    day = 0
    for i, (path, (title, sub, intro, prompts)) in enumerate(zip(files, CHAPTERS), 1):
        entries = rows(path, 6)
        if len(entries) != 7:
            raise SystemExit(f"{path}: expected 7 days, found {len(entries)}")
        s += [Spacer(1, 30 * mm), Paragraph(f"Week {i}", SUB), Spacer(1, 3 * mm), Paragraph(title, TITLE), Spacer(1, 4 * mm),
              Paragraph(sub, SUB), Spacer(1, 12 * mm), Paragraph(intro, BODY), PageBreak()]
        for ref, verse, reflection, prayer, declaration, step in entries:
            day += 1
            head = f"Day {day} of {total} · {title}"
            s += [Paragraph(head, KICKER), Paragraph("Today's Scripture", H1), Paragraph(f"“{verse}”", VERSE), Paragraph(ref, REF),
                  Paragraph("Reflection", H2), Paragraph(reflection, BODY), PageBreak(),
                  Paragraph(head, KICKER), Paragraph("Prayer", H1), Paragraph(prayer, BODY),
                  Paragraph("Declaration", H2), Paragraph(declaration, BIG),
                  Paragraph("Today's step", H2), Paragraph(step, BODY), PageBreak(),
                  Paragraph(head, KICKER), Paragraph("My notes", H1)]
            for prompt in prompts:
                s += [Paragraph(prompt, NOTE), Lines(4)]
            s.append(PageBreak())
    s += [Paragraph("Keep walking", H1),
          Paragraph("You have prayed through seventy days and ten areas of your life. Look back through your notes. Mark the prayers God has answered and the ones you are still carrying.", BODY),
          Paragraph("Then begin again. Scripture does not wear out with use. The second time through, you will see things you missed the first time, because you will not be the same person who started.", BODY),
          Paragraph("“Being confident of this very thing, that he which hath begun a good work in you will perform it until the day of Jesus Christ.”", VERSE), Paragraph("Philippians 1:6", REF)]
    return build("Faith-and-Abundance-Blueprint.pdf", "Faith & Abundance Blueprint", "A 70-day biblical guide of prayers, Scriptures and daily declarations for every area of your life", s)


def family_reflections():
    s = [Paragraph("How to use this guide", H1),
         Paragraph("Here are twelve gatherings for your family: one a week for three months, or whenever you are together. Each takes about fifteen minutes.", BODY),
         Paragraph("Sit where everyone can see each other. One person reads the Scripture and the short reading aloud. Then go through the questions, letting everyone answer, the youngest included. Nobody is corrected for an honest answer.", BODY),
         Paragraph("Close with the prayer and do the activity together. If you live alone, these gatherings work well over the telephone with a child, a grandchild or a friend.", BODY), PageBreak()]
    for i, (title, ref, verse, reading, q1, q2, q3, prayer, activity) in enumerate(rows(f"{SRC}/family-reflections.txt", 9), 1):
        s += [Paragraph(f"Gathering {i} of 12", KICKER), Paragraph(title, H1), Paragraph(f"“{verse}”", VERSE), Paragraph(ref, REF),
              Paragraph("Read aloud", H2), Paragraph(reading, BODY), PageBreak(),
              Paragraph(f"Gathering {i} of 12 · {title}", KICKER), Paragraph("Talk about it", H1)]
        s += [Paragraph(f"{n}. {q}", BODY) for n, q in enumerate((q1, q2, q3), 1)]
        s += [Paragraph("Pray together", H2), Paragraph(prayer, BODY), Paragraph("Do together", H2), Paragraph(activity, BODY), PageBreak()]
    s += [Paragraph("Our family notes", H1), Paragraph("Answered prayers, things said that we want to remember, and what we will do next.", NOTE), Lines(14)]
    return build("Family-Reflection-Guide.pdf", "Family Reflection Guide", "Twelve guided gatherings of Scripture, conversation and prayer for your household", s)


def family_devotionals():
    s = [Paragraph("About this collection", H1),
         Paragraph("These twenty-four devotionals are written for the whole family and gathered in four parts: for husbands and wives, for children and grandchildren, for hard seasons, and for gratitude and celebration.", BODY),
         Paragraph("Read one at the table, at bedtime or at the start of a family visit. Each has a Scripture, a short reading and a prayer to say together. Turn to the part that fits what your family is living through now.", BODY), PageBreak()]
    part = None
    entries = rows(f"{SRC}/family-devotionals.txt", 6)
    for i, (section, title, ref, verse, reading, prayer) in enumerate(entries, 1):
        if section != part:
            part = section
            s += [Spacer(1, 45 * mm), Paragraph(section, TITLE), PageBreak()]
        s += [Paragraph(f"{section} · {i} of {len(entries)}", KICKER), Paragraph(title, H1), Paragraph(f"“{verse}”", VERSE), Paragraph(ref, REF),
              Paragraph(reading, BODY), Paragraph("Pray together", H2), Paragraph(prayer, BODY), PageBreak()]
    s += [Paragraph("A blessing for your family", H1),
          Paragraph("“The Lord bless thee, and keep thee: The Lord make his face shine upon thee, and be gracious unto thee: The Lord lift up his countenance upon thee, and give thee peace.”", VERSE),
          Paragraph("Numbers 6:24-26", REF)]
    return build("Family-Devotional-Collection.pdf", "Family Devotional Collection", "Twenty-four devotionals for couples, children, hard seasons and days of thanksgiving", s)


if __name__ == "__main__":
    pages = blueprint()
    if pages < 201:
        raise SystemExit(f"The Blueprint is promised as 200+ pages; this build has {pages}")
    family_reflections()
    family_devotionals()
