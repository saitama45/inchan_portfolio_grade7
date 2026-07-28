/**
 * Fallback profile. The live site reads these details from the `Profile` tab of the
 * metadata Sheet (edited in /manage) and only falls back here when that tab is empty
 * or unreachable.
 */
export const defaultProfile = {
  name: 'Alex Rivera',
  shortName: 'Alex',
  grade: 'Grade 7',
  tagline: 'Curious mind. Kind heart. Brave ideas.',
  introduction:
    'Hi! I am Alex, a Grade 7 learner who enjoys asking questions, building creative projects, and finding new ways to help my community.',
  mantra: 'Small steps every day can lead to amazing places.',
  quickFacts: [
    { label: 'Favorite subject', value: 'Science' },
    { label: 'Currently learning', value: 'Digital illustration' },
    { label: 'Proudest skill', value: 'Creative problem-solving' },
  ],
  sections: [
    {
      id: 'personal-info',
      eyebrow: 'A little about me',
      title: 'Personal Info',
      icon: 'spark',
      color: 'yellow',
      text:
        'I am a thoughtful and energetic learner who likes working with others. I enjoy projects that let me combine research, art, and technology.',
    },
    {
      id: 'hobbies',
      eyebrow: 'Things that bring me joy',
      title: 'Hobbies',
      icon: 'palette',
      color: 'coral',
      text:
        'After school, I like sketching characters, reading mystery books, playing badminton, and experimenting with simple coding projects.',
    },
    {
      id: 'dreams',
      eyebrow: 'Where I hope to go',
      title: 'Dreams & Ambitions',
      icon: 'rocket',
      color: 'blue',
      text:
        'I hope to become a designer or engineer who creates useful things. My goal this year is to speak with more confidence and keep improving my writing.',
    },
    {
      id: 'best-day',
      eyebrow: 'A memory I treasure',
      title: 'My Best Day',
      icon: 'sun',
      color: 'yellow',
      text:
        'One of my best days was presenting our recycled-city model at the school exhibit. My team worked hard, solved problems together, and felt proud when visitors asked questions.',
    },
    {
      id: 'challenges',
      eyebrow: 'How I learned to grow',
      title: 'Challenging Moments',
      icon: 'mountain',
      color: 'green',
      text:
        'Speaking in front of a class used to make me nervous. I practiced in smaller groups, prepared note cards, and learned that courage grows each time I try.',
    },
    {
      id: 'mantra',
      eyebrow: 'Words I carry with me',
      title: 'Life Mantra',
      icon: 'quote',
      color: 'purple',
      text: '“Small steps every day can lead to amazing places.”',
    },
  ],
};
