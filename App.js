
import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity,
  FlatList, Image, StyleSheet, Alert,
  ActivityIndicator
} from "react-native";

import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "firebase/auth";

import {
  collection, getDocs, addDoc,
doc, getDoc, updateDoc, setDoc, serverTimestamp
} from "firebase/firestore";

import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";

import { auth, db } from "./firebase";

import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import AutoTesteScreen from "./AutoTeste";

const Stack = createNativeStackNavigator();

const Tab = createBottomTabNavigator();

const YELLOW = "#FFD400";
const BLACK = "#111111";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
});

async function feedback() {
  await Haptics.notificationAsync(
    Haptics.NotificationFeedbackType.Success
  );
}

async function notify(title, body) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: null
  });
}

// TELA 1 - LOGIN
function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [register, setRegister] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
  const emailLimpo = email.trim().toLowerCase();

  // Verificar campos vazios
  if (!emailLimpo || !password) {
    return Alert.alert(
      "Atenção",
      "Preencha todos os campos."
    );
  }

  // Validar formato do e-mail
  const emailValido =
    /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailLimpo);

  if (!emailValido) {
    return Alert.alert(
      "E-mail inválido",
      "Digite um endereço de e-mail válido. Exemplo: usuario@gmail.com"
    );
  }

  // Verificar tamanho mínimo da senha no cadastro
  if (register && password.length < 6) {
    return Alert.alert(
      "Senha inválida",
      "A senha deve ter pelo menos 6 caracteres."
    );
  }

  try {
    setLoading(true);

    if (register) {
      await createUserWithEmailAndPassword(
        auth,
        emailLimpo,
        password
      );

      await feedback();

      Alert.alert(
        "Cadastro realizado",
        "Sua conta foi criada com sucesso!"
      );

    } else {
      await signInWithEmailAndPassword(
        auth,
        emailLimpo,
        password
      );

      await feedback();
    }

  } catch (error) {
    let mensagem = "Não foi possível realizar a operação.";

    if (error.code === "auth/email-already-in-use") {
      mensagem = "Este e-mail já possui uma conta cadastrada.";
    } else if (error.code === "auth/invalid-email") {
      mensagem = "O endereço de e-mail é inválido.";
    } else if (error.code === "auth/weak-password") {
      mensagem = "A senha é muito fraca.";
    } else if (error.code === "auth/invalid-credential") {
      mensagem = "E-mail ou senha incorretos.";
    }

    Alert.alert("Erro", mensagem);

  } finally {
    setLoading(false);
  }
}
  

  return (
    <View style={styles.container}>
      
     <Image
      source={require("./assets/logo-vision-cell.png")}
      style={{
        width: 240,
        height: 160,
        resizeMode: "contain",
        marginBottom: 20
       }}
    />

      <TextInput
        style={styles.input}
        placeholder="Seu e-mail"
        placeholderTextColor="#999"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <TextInput
        style={styles.input}
        placeholder="Sua senha"
        placeholderTextColor="#999"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity
        style={styles.button}
        onPress={handleLogin}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "AGUARDE..." :
            register ? "CRIAR CONTA" : "ENTRAR"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => setRegister(!register)}
      >
        <Text style={styles.link}>
          {register ? "Já tenho conta. Entrar" :
            "Não tenho conta. Cadastrar"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// TELA 2 - CATÁLOGO
function CatalogScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProducts() {
      try {
        const snapshot = await getDocs(
          collection(db, "products")
        );

        setProducts(snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        })));
      } catch (error) {
        Alert.alert("Erro", "Não foi possível carregar os produtos.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={YELLOW} size="large" />
      </View>
    );
  }

  
return (
  <View style={styles.page}>
    <Image
      source={require("./assets/logo-vision-cell.png")}
      style={{
        width: 200,
        height: 90,
        resizeMode: "contain",
        alignSelf: "center",
        marginBottom: 10
      }}
    />

    <Text style={styles.heading}>NOSSOS CELULARES</Text>


      <FlatList
        data={products}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingBottom: 30 }}
        ListEmptyComponent={
          <Text style={styles.white}>
            Nenhum produto cadastrado.
          </Text>
        }
        
renderItem={({ item }) => (
  <TouchableOpacity
    style={styles.product}
    onPress={() => navigation.navigate(
      "Detalhes", { product: item }
    )}
  >
    <Image
      source={{ uri: item.imagem }}
      style={styles.productImage}
    />

    <View style={{ flex: 1 }}>
      <Text style={styles.productName}>
        {item.nome}
      </Text>

      <Text style={styles.price}>
        {Number(item.preco).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        })}
      </Text>

      <Text style={styles.white}>
        {item.descrição}
      </Text>

      <Text style={styles.white}>
        Ver detalhes →
      </Text>
    </View>
  </TouchableOpacity>
)}

        
      />

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate("Principal", {
  screen: "Carrinho"
})}
      >
        <Text style={styles.buttonText}>MEU CARRINHO</Text>
      </TouchableOpacity>

      
    </View>
  );
}

// TELA 3 - DETALHES

function DetailsScreen({ route, navigation }) {
  const { product } = route.params;

  async function addToCart() {
    try {
      const ref = doc(db, "users", auth.currentUser.uid);
      const snapshot = await getDoc(ref);

      const oldCart = snapshot.exists()
        ? snapshot.data().cart || []
        : [];

      const existing = oldCart.find(
        item => item.id === product.id
      );

      const newCart = existing
        ? oldCart.map(item =>
            item.id === product.id
              ? { ...item, quantity: (item.quantity || 0) + 1 }
              : item
          )
        : [...oldCart, { ...product, quantity: 1 }];

      const { setDoc } = await import("firebase/firestore");

      await setDoc(
        ref,
        { cart: newCart },
        { merge: true }
      );

      await feedback();

      await notify(
        "VISION CELL",
        product.nome + " adicionado ao carrinho!"
      );

      Alert.alert("Sucesso", "Produto adicionado!");

      navigation.navigate("Principal", {
        screen: "Carrinho"
      });

    } catch (error) {
      Alert.alert("Erro", error.message);
    }
  }

  return (
    <View style={styles.page}>

      <Image
        source={{ uri: product.imagem }}
        style={styles.detailImage}
        resizeMode="contain"
      />

      <Text style={styles.heading}>
        {product.nome}
      </Text>

      <Text style={styles.price}>
        {Number(product.preco).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        })}
      </Text>

      <Text style={styles.white}>
        {product["descrição"] || "Smartphone de alta qualidade."}
      </Text>

      <Text style={styles.white}>
        Estoque disponível: {product.stock ?? 0}
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={addToCart}
      >
        <Text style={styles.buttonText}>
          ADICIONAR AO CARRINHO
        </Text>
      </TouchableOpacity>

    </View>
  );
}


// TELA 4 - CARRINHO

function TeladoCarrinho({ navigation }) {
  const [cart, setCart] = useState([]);

  async function loadCart() {
    try {
      const ref = doc(db, "users", auth.currentUser.uid);
      const snapshot = await getDoc(ref);

      setCart(
        snapshot.exists() ? snapshot.data().cart || [] : []
      );
    } catch (error) {
      Alert.alert("Erro", "Não foi possível carregar o carrinho.");
    }
  }

  useEffect(() => {
    const unsubscribe = navigation.addListener("focus", loadCart);
    return unsubscribe;
  }, [navigation]);

 
async function removeItem(id) {
  try {
    if (!auth.currentUser) {
      return Alert.alert("Erro", "Faça login novamente.");
    }

    const userRef = doc(db, "users", auth.currentUser.uid);

    // Buscar o carrinho atualizado no Firebase
    const snapshot = await getDoc(userRef);

    const savedCart = snapshot.exists()
      ? snapshot.data().cart || []
      : [];

    // Remover somente o produto selecionado
    const newCart = savedCart.filter(
      item => String(item.id) !== String(id)
    );

    // Salvar o carrinho atualizado
    await setDoc(
      userRef,
      { cart: newCart },
      { merge: true }
    );

    // Atualizar a tela
    setCart(newCart);

    await feedback();

    Alert.alert("Sucesso", "Produto removido do carrinho!");

  } catch (error) {
    console.log("Erro ao remover produto:", error);

    Alert.alert(
      "Erro",
      "Não foi possível remover o produto: " + error.message
    );
  }
}


  const total = cart.reduce(
  (sum, item) => sum + Number(item.preco ?? item.price ?? 0) * Number(item.quantity || 1),
  0
);

  async function checkout() {
    if (!cart.length) {
      return Alert.alert("Carrinho vazio");
    }

    try {
      await addDoc(collection(db, "orders"), {
        userId: auth.currentUser.uid,
        products: cart,
        total,
        status: "Pendente",
        createdAt: serverTimestamp()
      });

      await updateDoc(
        doc(db, "users", auth.currentUser.uid),
        { cart: [] }
      );

      setCart([]);
      await feedback();
      await notify("Pedido recebido", "Seu pedido foi registrado!");

      Alert.alert("Sucesso", "Pedido registrado!");
    } catch (error) {
      Alert.alert("Erro", error.message);
    }
  }

  
return (
  <View style={styles.page}>
    <Image
      source={require("./assets/logo-vision-cell.png")}
      style={{
        width: 180,
        height: 80,
        resizeMode: "contain",
        alignSelf: "center",
        marginBottom: 5
      }}
    />

    <Text style={styles.heading}>MEU CARRINHO</Text>


      <FlatList
        data={cart}
        keyExtractor={item => String(item.id)}
        ListEmptyComponent={
          <Text style={styles.white}>
            Seu carrinho está vazio.
          </Text>
        }
        renderItem={({ item }) => (
        <View style={styles.cartItem}>
        <Text style={styles.productName}>
         {item.nome}
        </Text>

        <Text style={styles.white}>
          Quantidade: {item.quantity}
        </Text>

        <Text style={styles.price}>
          {Number(item.preco ?? item.price ?? 0).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL"
        })}
        </Text>

        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => removeItem(item.id)}
        >
         <Text style={styles.removeButtonText}>
        🗑 REMOVER PRODUTO
        </Text>
        </TouchableOpacity>
        </View>
        )}
        />

      <Text style={styles.white}>
        TOTAL: R$ {total.toFixed(2)}
      </Text>

      <TouchableOpacity
        style={styles.button}
        onPress={checkout}
      >
        <Text style={styles.buttonText}>
          FINALIZAR PEDIDO
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// NAVEGAÇÃO E AUTENTICAÇÃO

function CategoriesScreen({ navigation }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProducts() {
      try {
        const snapshot = await getDocs(collection(db, "products"));

        setProducts(
          snapshot.docs.map(item => ({
            id: item.id,
            ...item.data()
          }))
        );
      } catch (error) {
        Alert.alert("Erro", "Não foi possível carregar os celulares.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={YELLOW} size="large" />
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <Text style={styles.heading}>NOSSOS CELULARES</Text>

      <FlatList
        data={products}
        keyExtractor={item => item.id}
        ListEmptyComponent={
          <Text style={styles.white}>
            Nenhum celular cadastrado.
          </Text>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.product}
            onPress={() =>
              navigation.navigate("Detalhes", { product: item })
            }
          >
            <Image
              source={{ uri: item.imagem }}
              style={styles.productImage}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.productName}>
                {item.nome}
              </Text>

              <Text style={styles.price}>
                {Number(item.preco).toLocaleString("pt-BR", {
                  style: "currency",
                  currency: "BRL"
                })}
              </Text>

              <Text style={styles.white}>
                Ver detalhes →
              </Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}


function ProfileScreen({ navigation }) {
  return (
    <View style={styles.page}>
      <Text style={styles.heading}>MEU PERFIL</Text>
      <Text style={styles.white}>
        {auth.currentUser?.email || "Usuário"}
      </Text>
      <TouchableOpacity
  style={styles.button}
  onPress={() => navigation.navigate("AutoTeste")}
>
  <Text style={styles.buttonText}>
    EXECUTAR AUTOTESTE
  </Text>
</TouchableOpacity>
      <TouchableOpacity
        style={styles.button}
        onPress={() => signOut(auth)}
      >
        <Text style={styles.buttonText}>SAIR DA CONTA</Text>
      </TouchableOpacity>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: BLACK,
          borderTopColor: "#333",
          height: 65,
          paddingBottom: 8,
          paddingTop: 5
        },
        tabBarActiveTintColor: YELLOW,
        tabBarInactiveTintColor: "white"
      }}
    >
      <Tab.Screen
        name="Início"
        component={CatalogScreen}
        options={{
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>🏠</Text>
        }}
      />

      <Tab.Screen
        name="Categorias"
        component={CategoriesScreen}
        options={{
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>📱</Text>
        }}
      />

      <Tab.Screen
        name="Carrinho"
        component={TeladoCarrinho}
        options={{
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>🛒</Text>
        }}
      />

      <Tab.Screen
        name="Perfil"
        component={ProfileScreen}
        options={{
          tabBarIcon: () => <Text style={{ fontSize: 19 }}>👤</Text>
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
 
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, setUser);

    Notifications.requestPermissionsAsync();

    return unsubscribe;
  }, []);

  if (user === undefined) {
    return (
      <View style={styles.container}>
        <ActivityIndicator color={YELLOW} />
      </View>
    );
  }

  return (
    <NavigationContainer>
  <Stack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: BLACK },
      headerTintColor: YELLOW,
      contentStyle: { backgroundColor: BLACK }
    }}
  >
    {!user ? (
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ headerShown: false }}
      />
    ) : (
      <>
        <Stack.Screen
          name="Principal"
          component={MainTabs}
          options={{ headerShown: false }}
        />

        <Stack.Screen
          name="Detalhes"
          component={DetailsScreen}
          options={{ title: "Detalhes do produto" }}
        />
      </>
    )}
    <Stack.Screen
  name="AutoTeste"
  component={AutoTesteScreen}
  options={{ title: "Autoteste VISION CELL" }}
/>
  </Stack.Navigator>
</NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BLACK,
    justifyContent: "center",
    alignItems: "center",
    padding: 25
  },
  page: {
    flex: 1,
    backgroundColor: BLACK,
    padding: 20
  },
  logo: {
    color: YELLOW,
    fontSize: 28,
    fontWeight: "900",
    textAlign: "center",
    marginVertical: 15
  },
  subtitle: {
    color: "white",
    marginBottom: 35,
    textAlign: "center"
  },
  heading: {
    color: YELLOW,
    fontSize: 21,
    fontWeight: "bold",
    marginVertical: 15
  },
  input: {
    backgroundColor: "#292929",
    color: "white",
    padding: 16,
    borderRadius: 10,
    width: "100%",
    marginBottom: 15
  },
  button: {
    backgroundColor: YELLOW,
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginVertical: 12
  },
  buttonText: {
    color: BLACK,
    fontWeight: "900"
  },
  link: {
    color: YELLOW,
    textAlign: "center",
    marginTop: 20
  },
  white: {
    color: "white",
    marginVertical: 8
  },
  product: {
    backgroundColor: "#252525",
    padding: 12,
    borderRadius: 12,
    marginVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  productImage: {
    width: 95,
    height: 105,
    resizeMode: "contain"
  },
  detailImage: {
    width: "100%",
    height: 260,
    resizeMode: "contain"
  },
  productName: {
    color: "white",
    fontSize: 17,
    fontWeight: "bold"
  },
  price: {
    color: YELLOW,
    fontSize: 20,
    fontWeight: "bold",
    marginVertical: 10
  },

cartItem: {
  backgroundColor: "#252525",
  padding: 18,
  borderRadius: 12,
  marginVertical: 10,
  width: "100%",
  alignItems: "stretch"
},

removeButton: {
  backgroundColor: "#D62828",
  padding: 15,
  borderRadius: 10,
  alignItems: "center",
  marginTop: 15,
  width: "100%"
},

removeButtonText: {
  color: "white",
  fontWeight: "bold",
  fontSize: 15
},

});

