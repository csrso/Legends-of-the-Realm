const bannedNameTerms = ["nigger","nigga","faggot","kike","chink","spic","wetback","raghead","gook","coon","retard","tranny","whore","slut","bitch","cunt","fuck","shit","motherfucker","cock","dick","pussy","anus","asshole","bastard","penis","vagina","porn","rape","rapist","suicide","hitler","nazi"];
function normalizeNameForFilter(name) {
  const charMap = { "0":"o","1":"i","3":"e","4":"a","5":"s","7":"t","8":"b","@":"a","$":"s","!":"i" };
  return name.toLowerCase().split("").map((ch)=>charMap[ch] || ch).join("").replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");
}
function containsBlockedPattern(name) {
  const normalized = normalizeNameForFilter(name);
  if (bannedNameTerms.some((term) => normalized.includes(term))) return true;
  const suspiciousPatterns = [/n+i+g+e*r+/,/f+a+g+o*t+/,/c+h+i+n+k+/,/s+p+i+c+/,/k+i+k+e+/,/c+u+n+t+/,/f+u+c+k+/,/s+h+i+t+/,/b+i+t+c+h+/,/r+a+p+e+/,/n+a+z+i+/];
  return suspiciousPatterns.some((pattern) => pattern.test(normalized));
}
function isValidCharacterName(name) {
  if (!name) return false;
  const trimmed = name.trim();
  if (trimmed.length < 3 || trimmed.length > 16) return false;
  if (!/^[a-zA-Z0-9 _\-]+$/.test(trimmed)) return false;
  if (/^[_\- ]+$/.test(trimmed)) return false;
  if (/ {2,}/.test(trimmed)) return false;
  if (containsBlockedPattern(trimmed)) return false;
  return true;
}
module.exports = { isValidCharacterName };
