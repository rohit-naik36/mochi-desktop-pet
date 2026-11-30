# Mochi privacy policy

_Last updated: 21 November 2026_

Mochi is a desktop pet that keeps you company while you work. This policy explains what it stores and what it doesn't.

## The short version

Mochi does not collect, send or sell any of your data. It works fully offline, apart from the update check on the Mac version downloaded from our website (see below). Nothing you do in Mochi leaves your computer.

## What Mochi stores on your computer

To remember things between sessions, Mochi keeps one file on your own PC (in your Windows user profile, inside Mochi's app data folder). It contains:

- the name you asked Mochi to call you, your buddy's look, name and gender, and your language
- your settings (reminders, wandering, where the buddy sits on screen)
- your buddy's happiness, hunger and energy
- points, badges, streak days and activity counts
- your sleep schedule choice and the start and end times of your last 14 long breaks (so Mochi can learn a night shifter's hours)
- your daily mood check-ins (a number from 1 to 5 per day)
- the "good things" you put in the gratitude jar
- when you tend to act on each reminder: counts per hour of the week, and whether your keyboard and mouse went quiet after you tapped Done (this uses only the time since your last input, never what you type)

**Learn my rhythm** is on by default. Mochi uses those counts to show reminders at times you are likely to act on them, and to ask about your mood more gently after a run of low days. The counts stay on your computer, are never sent anywhere, and are never added to a company's team totals. Turn it off, or clear it, from the tray menu under **Settings → Reminders**: **Learn my rhythm** and **Forget my rhythm**.

Worries you type into **Feed me a worry** are never saved. Mochi reads them on your computer to write a reply, then forgets them.

**Smarter replies (beta)**, in the Mochi for Teams edition, uses a small open AI model (Qwen3.5) that is installed with Mochi. It writes replies on your computer, so your worries are never sent anywhere. You can turn it off in Settings.

## What Mochi does not do

- No accounts, analytics, tracking, advertising or cloud sync. Mochi makes no automatic internet connection, except the update check on the Mac version downloaded from our website (below) and, if your employer uses Mochi for Teams, the connections described under Mochi for Teams.
- No access to your files, camera, microphone, location or contacts.
- **Notice which app I'm in** is off unless you turn it on. When it's on, Mochi checks the name of the app in front about once a minute (for example "Excel"), so it can make a joke and suggest a break after a long stretch. It never reads window titles, websites or what's on your screen, and the app name is never saved or sent anywhere, including to an employer.
- To know when you're away, Mochi asks Windows how many seconds it has been since the mouse or keyboard was last used. It never sees what you type or where you click.
- So its eyes can follow your mouse pointer, Mochi checks where the pointer is on screen a few times a second. That position is used only for the eyes, never saved and never sent anywhere.
- No data shared with anyone, including the developer.

## Update checks (Mac, downloaded from our website only)

The Mac app checks GitHub about once a day to see whether a newer release exists. This check shares your IP address and the app version with GitHub, and nothing else. It sends nothing about you, your settings or how you use Mochi, and we receive no information from it. Updates are installed only if they are signed and notarized by us. The first time you run Mochi it tells you about this, and you can turn it off any time in Settings. Versions from the Mac App Store or Microsoft Store are updated by those stores and do not make this request.

## Mochi for Teams (company edition)

If your employer gives you Mochi for Teams, two small things are sent to the Mochi for Teams server (hosted by Supabase in Mumbai, India). Nothing else changes. On the Mac version downloaded from our website, the update check described above also applies.

- **A daily licence check.** It contains your company's join code, a one-way hash of your computer's id (so one laptop counts as one seat), the app version and, on Windows, which company Microsoft Entra tenant or domain the laptop is joined to. The server adds a secret to the hash before keeping it and stores only the company and the month. It sends back your company's support contacts, team list, welcome note, wellness campaigns and weekly question.
- **Weekly team totals, only if you turn them on.** Counts for one finished week: mood check-ins by level, worry themes (never the words), reminders shown and done, real breaks, late nights, calls, features used and, if you answer it, your answer to your company's weekly question (as an option number). No name, email or computer id is attached, and each week is sent at a random time apart from the licence check. The Mochi for Teams window shows exactly what would be sent. Your company sees totals for groups of 8 or more people, rounded to the nearest 5, never one person's numbers.

Weekly totals are kept for a year. Seat records are kept while your company is a customer. Leaving the company in Mochi stops both.

## Your control

Uninstalling Mochi removes the app. To delete your saved data too, delete Mochi's app data folder. You can also change or clear your name at any time from Mochi's right-click menu.

## Safety

Mochi is a friendly companion, not a medical or mental health service. If you are thinking about suicide or self-harm, or are in danger, please contact Tele-MANAS (14416), KIRAN (1800-599-0019), Vandrevala Foundation (+91 9999 666 555) or emergency services (112) in India. Outside India, call your local emergency number or find a free helpline at https://findahelpline.com.

## Children

Mochi does not knowingly collect any information from anyone, including children.

## Changes and contact

If this policy changes, the new version will be published here with a new date. For questions, open an issue at https://github.com/rohit-naik36/mochi-desktop-pet/issues.
