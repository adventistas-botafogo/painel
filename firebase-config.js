// Configuração do Firebase (banco de dados dos cadastros de perfil e de eventos).
// Se voltar a ser "null", as áreas "Meu perfil", "Cadastrar evento" e "Aprovações"
// mostram um aviso de que estão em preparação; o resto do app funciona normalmente.
//
// Para ativar: siga o passo a passo em COMO-ATIVAR-CADASTROS.md e cole aqui o
// objeto firebaseConfig que o Firebase mostra (apiKey, authDomain, projectId...).
// Esses dados não são senha: podem ficar públicos. Quem protege os cadastros são
// as regras do arquivo firestore.rules.
export const firebaseConfig = {
  apiKey: "AIzaSyDjAZJBDI9ssHAfnEb59CHpISsdpfOg6Tc",
  authDomain: "painel-botafogo.firebaseapp.com",
  projectId: "painel-botafogo",
  storageBucket: "painel-botafogo.firebasestorage.app",
  messagingSenderId: "332622508798",
  appId: "1:332622508798:web:8622cba7ed3b39bd09ebaf"
};
