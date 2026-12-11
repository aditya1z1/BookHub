export const categoryGroups = [
  { name: 'School Books', categories: ['NCERT Class 1 to Class 12', 'CBSE Books', 'ICSE Books', 'State Board Books'] },
  { name: 'College Books', categories: ['BCA', 'B.Tech', 'B.Com', 'BBA', 'BA', 'MBA', 'MCA', 'Other University Books'] },
  { name: 'Competitive Exam Books', categories: ['UPSC', 'SSC', 'Banking', 'NDA', 'JEE', 'NEET', 'CUET', 'GATE'] },
  { name: 'Other Books', categories: ['Communication Skills', 'English Speaking', 'Personality Development', 'Programming Languages', 'Computer Science', 'Artificial Intelligence', 'Data Science', 'Self-Help', 'Motivational', 'Novels', 'Story Books', 'Biography', 'General Knowledge'] },
]

export const allCategories = categoryGroups.flatMap(group => group.categories)
export const schoolClasses = Array.from({ length: 12 }, (_, index) => `Class ${index + 1}`)
export const bookConditions = ['New', 'Like New', 'Good', 'Acceptable']
export const boards = ['CBSE', 'ICSE', 'State Board']
export const languages = ['English', 'Hindi', 'Bengali', 'Gujarati', 'Kannada', 'Malayalam', 'Marathi', 'Tamil', 'Telugu', 'Urdu']

export function getDiscountPercentage(book) {
  const original = Number(book.originalPrice ?? book.old ?? 0)
  const selling = Number(book.sellingPrice ?? book.price ?? 0)
  if (!original || original <= selling) return 0
  return Math.round((1 - selling / original) * 100)
}
