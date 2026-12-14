// Smart worry matching: a few example worries for each worry-bank situation, the way people
// actually type them. worry-embed.js compares a new worry with these to tell which situation
// it is about, even when it uses none of worry-bank.js's situation words.
// Keep them short, varied and in the user's voice. Not shown to anyone.
module.exports = {
  bad_day: ['today has been rubbish from the moment I woke up', 'everything keeps going wrong today', 'one of those days where nothing works', 'missed the bus, then spilled tea on my laptop', 'what a long, annoying day', 'today just will not end'],
  criticism: ['my lead said my work was sloppy', 'the client hated the draft', 'got a bad rating in my review', 'someone picked my design apart in the meeting', 'my teacher said my essay was weak', 'the comments on my pull request were brutal'],
  deadline: ['the project is due on friday and I am way behind', 'I have three things due today', 'not enough hours to finish this before it is due', 'the submission closes at midnight', 'I keep getting more tasks with the same due date', 'I am going to miss the deadline'],
  exams_interviews: ['my final exam is coming up and I have not revised', 'job interview this week and I am nervous', 'I have to present to the whole department', 'scared I will blank in the test', 'second round interview with the director', 'giving a talk at a conference'],
  exhausted: ['I am so tired all the time', 'nothing left in the tank', 'I feel completely drained after this week', 'I have been working nonstop and I am fried', 'too tired to even think', 'I need a break so badly'],
  future_uncertainty: ['I do not know where my life is going', 'scared about what happens next year', 'no idea if I made the right choice', 'everything feels up in the air right now', 'worried about the future', 'what if it never gets better'],
  good_news: ['I got the job!', 'I passed!', 'my project finally launched', 'we won the pitch', 'I finished the marathon', 'got amazing news today'],
  grief: ['my grandfather died', 'I miss my mum so much since she passed', 'my cat died this week', 'it is the anniversary of my friend dying', 'we lost our dog', 'I cannot stop crying since the funeral'],
  health_worry: ['the doctor wants more tests', 'I found a lump and I am scared', 'my chest has felt tight for days', 'waiting for my scan results', 'my dad is really sick', 'I keep getting headaches'],
  impostor: ['I feel like a fraud at work', 'everyone else seems to know what they are doing except me', 'I do not belong in this team', 'they will realise they hired the wrong person', 'I got lucky, I am not actually good at this', 'I am out of my depth in this new role'],
  job_loss: ['I just got laid off', 'they are cutting jobs and I might be next', 'my contract was not renewed', 'I was fired today', 'the company is shutting down', 'I have been unemployed for months'],
  loneliness: ['I feel so alone', 'no one ever asks how I am', 'all my friends are busy with their own lives', 'I have nobody to talk to', 'I spend every weekend by myself', 'I feel left out of everything'],
  mistake: ['I made a huge mistake at work', 'I sent the wrong file to my boss', 'I forgot an important meeting', 'I messed up the numbers in the report', 'I deleted something I should not have', 'it was my fault the launch failed'],
  money: ['I cannot afford rent this month', 'my savings are almost gone', 'I owe so much on my card', 'bills keep piling up', 'my salary is late again', 'worried about paying off my loan'],
  relationships: ['my girlfriend and I had a big fight', 'my parents keep pressuring me', 'my friend said something really hurtful', 'my marriage feels distant', 'my sister and I are not talking', 'I think my partner is going to leave'],
  self_criticism: ['I am so stupid', 'I hate myself for this', 'I am useless at everything', 'why can I never get anything right', 'I am such a disappointment', 'I am not good at anything'],
  sleep_late: ['I cannot fall asleep', 'it is 3am and I am wide awake', 'I keep waking up in the night', 'my mind races when I lie down', 'up way too late again', 'I have not slept properly in days'],
  stuck_bored: ['I am so bored at work', 'every day feels exactly the same', 'I have no motivation to do anything', 'stuck in a rut', 'my job feels pointless and dull', 'I keep procrastinating on everything'],
  venting: ['I just need to vent', 'let me complain for a minute', 'I need to get this off my chest', 'honestly I just want to rant', 'not looking for advice, just need to say it', 'ugh I am so annoyed right now'],
  work_conflict: ['my manager keeps micromanaging me', 'a colleague is being passive aggressive', 'my boss took credit for my idea', 'office politics are exhausting', 'my teammate never does their share', 'I had an argument with a coworker'],
};
