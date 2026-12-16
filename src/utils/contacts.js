// Me contact nu rakhelu naam (nickname). Fakt mane dekhay; asal naam real_name ma rahe.
//   Badhe "name" j vaparay che, etle ahi ek vaar badlo etle list, chat, call badhe badlay.
//   Samne vala ne JATU hoy (jem ke @mention, birthday wish) tya real_name vaapro.
export const withNickname = (user) => {
  const realName = user.real_name ?? user.name;
  return { ...user, real_name: realName, name: user.nickname || realName };
};

// Sidebar search: me rakhelu naam, asal naam ke username
export const matchesSearch = (chat, term) => {
  const wanted = term.toLowerCase().replace(/^@/, '');
  return [chat.name, chat.real_name, chat.username].some((text) => text?.toLowerCase().includes(wanted));
};
