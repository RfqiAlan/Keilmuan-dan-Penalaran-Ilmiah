export const shareUrlFor = (token) => `${window.location.origin}/s/${token}`;

export const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};
