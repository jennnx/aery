export function getOS() {
  const userAgent = window.navigator.userAgent.toLowerCase();
  let os = 'Unknown';

  if (
    userAgent.includes('macintosh') ||
    userAgent.includes('macintel') ||
    userAgent.includes('macos')
  ) {
    os = 'macOS';
  } else if (
    userAgent.includes('windows') ||
    userAgent.includes('win32') ||
    userAgent.includes('win64')
  ) {
    os = 'Windows';
  } else if (userAgent.includes('android')) {
    os = 'Android';
  } else if (
    userAgent.includes('iphone') ||
    userAgent.includes('ipad') ||
    userAgent.includes('ipod')
  ) {
    os = 'iOS';
  } else if (userAgent.includes('linux')) {
    os = 'Linux';
  }

  return os;
}
