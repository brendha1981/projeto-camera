import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  SafeAreaView,
  Image,
  ScrollView,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";

const pickImageWeb = async () => {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => {
      const file = input.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
      }
    };
    input.click();
  });
};

export default function App() {
  const [photo, setPhoto] = useState(null);
  const [filteredPhoto, setFilteredPhoto] = useState(null);
  const [selectedFilter, setSelectedFilter] = useState(null);
  const [showIntro, setShowIntro] = useState(true);
  const [loading, setLoading] = useState(false);

  const filters = [
    "gibibli",
    "pixelart",
    "bobbie godies",
    "pistache",
    "vintage",
    "preto e branco",
    "cyberpunk",
  ];

  const openAlbum = async () => {
    if (Platform.OS === "web") {
      try {
        const uri = await pickImageWeb();
        setPhoto(uri);
        setFilteredPhoto(null);
        setSelectedFilter(null);
        setShowIntro(false);
      } catch (err) {
        Alert.alert("Erro", "Falha ao carregar imagem.");
      }
      return;
    }

    const options = { mediaType: "photo", quality: 1, selectionLimit: 1 };
    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.errorCode) return;
      if (response.assets && response.assets.length > 0) {
        setPhoto(response.assets[0].uri);
        setFilteredPhoto(null);
        setSelectedFilter(null);
        setShowIntro(false);
      }
    });
  };

  const openCamera = async () => {
    if (Platform.OS === "web") {
      Alert.alert("Aviso", "A câmera não é suportada no navegador.");
      return;
    }

    const options = { mediaType: "photo", quality: 1, saveToPhotos: true };
    const response = await launchCamera(options);
    if (response.didCancel || response.errorCode) return;
    if (response.assets && response.assets.length > 0) {
      setPhoto(response.assets[0].uri);
      setFilteredPhoto(null);
      setSelectedFilter(null);
      setShowIntro(false);
    }
  };

  const applyFilter = async (filter) => {
    if (!photo) {
      Alert.alert("Erro", "Selecione uma foto primeiro.");
      return;
    }

    setSelectedFilter(filter);
    setLoading(true);

    try {
      let response;

      if (Platform.OS === "web") {
        const base64Data = photo.replace(/^data:image\/\w+;base64,/, "");
        console.log("Enviando Web Base64, tamanho:", base64Data.length);

        response = await fetch("https://api-mural.onrender.com/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: base64Data,
            filter: filter,
          }),
        });
      } else {
        const data = new FormData();
        data.append("image", {
          uri: photo.startsWith("file://") ? photo : "file://" + photo,
          type: "image/jpeg",
          name: "photo.jpg",
        });
        data.append("filter", filter);

        console.log("Enviando Mobile FormData:", data);

        response = await fetch("https://api-mural.onrender.com/generate", {
          method: "POST",
          body: data,
        });
      }

      const text = await response.text();
      console.log("Resposta da API:", text);

      let result;
      try {
        result = JSON.parse(text);
      } catch (e) {
        throw new Error("Resposta da API não é JSON válido");
      }

      if (result?.imageUrl) {
        setFilteredPhoto({ uri: result.imageUrl });
      } else {
        throw new Error("Resposta inválida da API");
      }
    } catch (error) {
      console.error("Erro ao gerar imagem:", error);
      Alert.alert("Erro", "Falha ao gerar imagem IA.");
    } finally {
      setLoading(false);
    }
  };

  if (showIntro) {
    return (
      <SafeAreaView style={[styles.container, styles.introContainer]}>
        <Text style={styles.introTitle}>🎨 Bem-vindo ao PhotoVibes!</Text>
        <Text style={styles.introText}>
          Capture ou escolha uma foto e aplique filtros incríveis!
        </Text>
        <TouchableOpacity
          style={styles.startButton}
          onPress={() => setShowIntro(false)}
        >
          <Text style={styles.startButtonText}>Começar</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.buttons}>
        <TouchableOpacity style={styles.button} onPress={openAlbum}>
          <Text style={styles.text}>📁 Álbum</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={openCamera}>
          <Text style={styles.text}>📸 Câmera</Text>
        </TouchableOpacity>
      </View>

      {photo && (
        <>
          <View
            style={{
              width: "100%",
              height: 300,
              marginBottom: 20,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <Image
              source={filteredPhoto ? filteredPhoto : { uri: photo }}
              style={styles.image}
              resizeMode="cover"
            />
            {loading && (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color="#ff1493" />
                <Text style={{ color: "#fff", marginTop: 10 }}>
                  Gerando imagem...
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.filterTitle}>Escolha um filtro:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {filters.map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterButton,
                  selectedFilter === filter && styles.filterButtonSelected,
                ]}
                onPress={() => applyFilter(filter)}
              >
                <Text style={styles.filterText}>{filter}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {selectedFilter && (
            <Text style={styles.selectedFilter}>
              Filtro aplicado: {selectedFilter}
            </Text>
          )}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 16,
    backgroundColor: "#f0f8ff",
  },
  introContainer: {
    justifyContent: "center",
    paddingHorizontal: 30,
    backgroundColor: "#ffe4e1",
  },
  introTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#ff69b4",
    textAlign: "center",
    marginBottom: 20,
  },
  introText: {
    fontSize: 16,
    color: "#333",
    textAlign: "center",
    marginBottom: 30,
  },
  startButton: {
    backgroundColor: "#ff69b4",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  startButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  buttons: {
    marginTop: 30,
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#ffb6c1",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    minWidth: 120,
    alignItems: "center",
  },
  text: { color: "#fff", fontWeight: "600", fontSize: 16 },
  image: { width: "100%", height: 300, borderRadius: 16 },
  loadingOverlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  filterTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    alignSelf: "flex-start",
    color: "#ff69b4",
  },
  filterRow: { flexDirection: "row", alignItems: "center", paddingRight: 10 },
  filterButton: {
    backgroundColor: "#ffb6c1",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 10,
  },
  filterButtonSelected: { backgroundColor: "#ff1493" },
  filterText: { color: "#fff", fontSize: 14, fontWeight: "600" },
  selectedFilter: {
    marginTop: 12,
    fontSize: 15,
    fontWeight: "500",
    color: "#ff1493",
  },
});
