export const en = {
  brand: 'SlotShare',
  brandSub: 'Specialist appointment services',
  home: 'Overview',
  language: 'Language',
  enLabel: 'English', taLabel: 'தமிழ்',
  heading: 'Specialist appointment services',
  description: 'A single place for specialist clinic appointments and recovered appointment opportunities.',
  notice: 'Development preview — synthetic data only',
  availability: 'Service status',
  checking: 'Checking application connection…',
  online: 'Application connected',
  offline: 'Application unavailable',
  healthHelp: 'Connection status only. Appointment booking has not been enabled in this development build.',
  refresh: 'Check connection',
  info: 'Appointments and waitlist',
  upcoming: 'Coming in later development steps',
  infoText: 'Booking, patient sign-in, waitlist and appointment offers will become available after implementation and verification.',
  privacy: 'This development environment does not collect patient information.',
} as const;
type Key = keyof typeof en;
export const ta: Record<Key,string> = {
  brand:'SlotShare',brandSub:'சிறப்பு மருத்துவ நேரச் சேவைகள்',home:'முகப்பு',language:'மொழி',
  enLabel:'English',taLabel:'தமிழ்',heading:'சிறப்பு மருத்துவ நேரச் சேவைகள்',
  description:'சிறப்பு மருத்துவமனை நேர முன்பதிவுகள் மற்றும் மீண்டும் கிடைக்கும் நேர வாய்ப்புகளுக்கான ஒரே இடம்.',
  notice:'மேம்பாட்டு முன்னோட்டம் — செயற்கைத் தரவு மட்டும்',availability:'சேவை நிலை',
  checking:'செயலி இணைப்பைச் சரிபார்க்கிறது…',online:'செயலி இணைக்கப்பட்டுள்ளது',offline:'செயலி கிடைக்கவில்லை',
  healthHelp:'இணைப்பின் நிலை மட்டும். இந்த மேம்பாட்டுப் பதிப்பில் நேர முன்பதிவு இன்னும் செயல்படுத்தப்படவில்லை.',
  refresh:'இணைப்பைச் சரிபார்',info:'முன்பதிவுகள் மற்றும் காத்திருப்புப் பட்டியல்',
  upcoming:'அடுத்த மேம்பாட்டு படிகளில் கிடைக்கும்',
  infoText:'செயலாக்கம் மற்றும் சரிபார்ப்பிற்குப் பிறகு முன்பதிவு, நோயாளர் உள்நுழைவு, காத்திருப்புப் பட்டியல் மற்றும் நேர வாய்ப்புகள் கிடைக்கும்.',
  privacy:'இந்த மேம்பாட்டுச் சூழல் நோயாளர் தகவல்களைச் சேகரிப்பதில்லை.'
};
export const resources = { en: {translation:en}, ta:{translation:ta} };
