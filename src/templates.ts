export interface Template {
  slug: string;
  name: string;
  legend: { label: string; color: string }[];
}

export const TEMPLATES: Template[] = [
  {
    slug: 'coffee',
    name: 'Coffee Tracker',
    legend: [
      { label: 'None', color: '#d09a5b' },
      { label: '1 cup', color: '#a03a35' },
      { label: '2 cups', color: '#74402f' },
      { label: '3 cups', color: '#4a2a25' },
      { label: '4+ cups', color: '#2c2a2d' },
    ],
  },
  {
    slug: 'job',
    name: 'Days I Wanted to Quit My Job',
    legend: [
      { label: 'I actually like my job', color: '#f58a5b' },
      { label: 'I need a vacation', color: '#58ad54' },
      { label: "I can't do this anymore", color: '#f5dc3d' },
      { label: 'Mentally handed in my resignation', color: '#4fa9e0' },
      { label: 'Day off', color: '#2c2a2d' },
    ],
  },
  {
    slug: 'mood',
    name: 'Mood',
    legend: [
      { label: 'Great', color: '#f5dc3d' },
      { label: 'Good', color: '#58ad54' },
      { label: 'Okay', color: '#8ed0e8' },
      { label: 'Low', color: '#6a5fc0' },
      { label: 'Awful', color: '#2c2a2d' },
    ],
  },
  {
    slug: 'sleep',
    name: 'Sleep',
    legend: [
      { label: 'Under 5 hours', color: '#a03a35' },
      { label: '5–6 hours', color: '#f2a93b' },
      { label: '7–8 hours', color: '#8ed0e8' },
      { label: '9+ hours', color: '#2f62b5' },
    ],
  },
  {
    slug: 'workout',
    name: 'Workout',
    legend: [
      { label: 'Rest', color: '#f3b6c0' },
      { label: 'Walk', color: '#b9cf5a' },
      { label: 'Strength', color: '#d9483b' },
      { label: 'Cardio', color: '#4fa9e0' },
      { label: 'Stretching', color: '#b08bd6' },
    ],
  },
  {
    slug: 'reading',
    name: 'Reading',
    legend: [
      { label: "Didn't read", color: '#8f8a84' },
      { label: 'A few pages', color: '#f2a93b' },
      { label: 'A chapter', color: '#56b8a6' },
      { label: "Couldn't put it down", color: '#d95b9a' },
    ],
  },
];
