import React, { useState } from "react";

import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  StyleSheet
} from "react-native";

import {
  collection,
  getDocs,
  doc,
  getDoc
} from "firebase/firestore";

import { auth, db } from "./firebase";

const YELLOW = "#FFD400";
const BLACK = "#111111";

export default function AutoTesteScreen() {
  const [tests, setTests] = useState([]);
  const [testing, setTesting] = useState(false);

  async function runAutoTest() {
    setTesting(true);
    setTests([]);

    const results = [];

    const addResult = (name, ok, detail) => {
      results.push({ name, ok, detail });
      setTests([...results]);
    };

    // TESTE 1 - LOGIN
    const currentUser = auth.currentUser;

    addResult(
      "Usuário autenticado",
      !!currentUser,
      currentUser
        ? `Conectado como ${currentUser.email}`
        : "Nenhum usuário conectado"
    );

    if (!currentUser) {
      addResult(
        "Leitura do carrinho",
        false,
        "Faça login para testar o carrinho."
      );

      setTesting(false);
      return;
    }

    // TESTE 2 - FIREBASE E PRODUTOS
    let products = [];

    try {
      const snapshot = await getDocs(
        collection(db, "products")
      );

      products = snapshot.docs.map(item => ({
        id: item.id,
        ...item.data()
      }));

      addResult(
        "Conexão com Firestore / produtos",
        true,
        `${products.length} produto(s) encontrado(s).`
      );

    } catch (error) {
      addResult(
        "Conexão com Firestore / produtos",
        false,
        error.message
      );
    }

    // TESTE 3 - DADOS DOS PRODUTOS
    if (products.length > 0) {

      const invalidProducts = products.filter(product =>
        !product.nome ||
        !Number.isFinite(Number(product.preco)) ||
        Number(product.preco) <= 0
      );

      addResult(
        "Dados dos produtos",
        invalidProducts.length === 0,
        invalidProducts.length === 0
          ? "Nomes e preços válidos."
          : `${invalidProducts.length} produto(s) com nome ou preço inválido.`
      );

    } else {

      addResult(
        "Dados dos produtos",
        false,
        "Nenhum produto disponível para validar."
      );

    }

    // TESTE 4 - CARRINHO
    try {

      const userRef = doc(
        db,
        "users",
        currentUser.uid
      );

      const userSnapshot = await getDoc(userRef);

      const cart = userSnapshot.exists()
        ? userSnapshot.data().cart || []
        : [];

      addResult(
        "Leitura do carrinho",
        true,
        `${cart.length} item(ns) no carrinho.`
      );

      // TESTE 5 - PREÇOS E QUANTIDADES
      const invalidCartItems = cart.filter(item => {

        const price = Number(
          item.preco ?? item.price
        );

        const quantity = Number(item.quantity);

        return (
          !Number.isFinite(price) ||
          price < 0 ||
          !Number.isInteger(quantity) ||
          quantity < 1
        );

      });

      addResult(
        "Preços e quantidades do carrinho",
        invalidCartItems.length === 0,
        invalidCartItems.length === 0
          ? "Todos os itens possuem valores válidos."
          : `${invalidCartItems.length} item(ns) com preço ou quantidade inválida.`
      );

    } catch (error) {

      addResult(
        "Leitura do carrinho",
        false,
        error.message
      );

      addResult(
        "Preços e quantidades do carrinho",
        false,
        "Não foi possível validar sem ler o carrinho."
      );

    }

    setTesting(false);
  }

  const passed = tests.filter(
    test => test.ok
  ).length;

  const failed = tests.filter(
    test => !test.ok
  ).length;

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
    >

      <Text style={styles.title}>
        AUTOTESTE VISION CELL
      </Text>

      <Text style={styles.description}>
        Verificação de login, Firebase, catálogo
        de produtos e carrinho.
      </Text>

      <TouchableOpacity
        style={[
          styles.button,
          testing && styles.buttonDisabled
        ]}
        onPress={runAutoTest}
        disabled={testing}
      >

        {testing ? (

          <ActivityIndicator color={BLACK} />

        ) : (

          <Text style={styles.buttonText}>
            EXECUTAR AUTOTESTE
          </Text>

        )}

      </TouchableOpacity>

      {tests.length > 0 && (

        <View style={styles.results}>

          <Text style={styles.summary}>
            {passed} aprovado(s) • {failed} falha(s)
          </Text>

          {tests.map((test, index) => (

            <View
              key={`${test.name}-${index}`}
              style={styles.result}
            >

              <Text
                style={{
                  color: test.ok ? "#65D98A" : "#FF7777",
                  fontWeight: "bold"
                }}
              >

                {test.ok ? "✓ APROVADO" : "✕ FALHOU"}
                {" — "}
                {test.name}

              </Text>

              <Text style={styles.detail}>
                {test.detail}
              </Text>

            </View>

          ))}

        </View>

      )}

    </ScrollView>
  );
}

const styles = StyleSheet.create({

  page: {
    flex: 1,
    backgroundColor: BLACK
  },

  content: {
    padding: 20,
    paddingBottom: 40
  },

  title: {
    color: YELLOW,
    fontSize: 23,
    fontWeight: "900",
    marginVertical: 18
  },

  description: {
    color: "white",
    marginBottom: 15,
    lineHeight: 21
  },

  button: {
    backgroundColor: YELLOW,
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginVertical: 12
  },

  buttonDisabled: {
    opacity: 0.7
  },

  buttonText: {
    color: BLACK,
    fontWeight: "900"
  },

  results: {
    marginTop: 15
  },

  summary: {
    color: "white",
    fontWeight: "bold",
    marginBottom: 10
  },

  result: {
    backgroundColor: "#252525",
    padding: 12,
    borderRadius: 10,
    marginVertical: 5
  },

  detail: {
    color: "white",
    marginTop: 5
  }

});