import {
  CircomProofLib,
  CircomProofResult,
  generateCircomProof,
  ProofLibOption,
  verifyCircomProof,
} from "@/modules/mopro";
import { Asset } from "expo-asset";
import * as FileSystem from "expo-file-system/legacy";
import { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import multiplierZkey from "../../assets/multiplier2_final.zkey";

export default function HomeScreen() {
  const [inputA, setInputA] = useState("3");
  const [inputB, setInputB] = useState("5");
  const [result, setResult] = useState<string>("");
  const [proof, setProof] = useState<CircomProofResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [zkeyPath, setZkeyPath] = useState<string>("");

  const normalizePathForNative = (p: string): string => {
    if (Platform.OS === "android" && p.startsWith("file://")) {
      return p.replace("file://", "");
    }
    return p;
  };

  const loadZkey = async (): Promise<string> => {
    try {
      const asset = Asset.fromModule(multiplierZkey);
      await asset.downloadAsync();
      const localUri = asset.localUri || asset.uri;

      const filename = "multiplier2_final.zkey";
      const destPath = `${FileSystem.documentDirectory}${filename}`;

      const fileInfo = await FileSystem.getInfoAsync(destPath);
      if (!fileInfo.exists) {
        await FileSystem.copyAsync({
          from: localUri,
          to: destPath,
        });
      }

      const normalized = normalizePathForNative(destPath);
      setZkeyPath(normalized);
      return normalized;
    } catch (error) {
      console.error("Error loading zkey:", error);
      setResult(`Error loading zkey: ${error}`);
      throw error instanceof Error ? error : new Error(String(error));
    }
  };

  const handleGenerateProof = async () => {
    setLoading(true);
    setResult("");

    try {
      let path: string = zkeyPath;
      if (!path) {
        path = await loadZkey();
      }

      const circuitInputs = {
        a: inputA,
        b: inputB,
      };

      const proofLib: CircomProofLib = {
        proofLib: ProofLibOption.Rapidsnark,
      };

      const startTime = Date.now();

      const proofResult = await generateCircomProof(
        normalizePathForNative(path),
        JSON.stringify(circuitInputs),
        proofLib
      );

      const endTime = Date.now();
      const duration = endTime - startTime;

      setProof(proofResult);
      setResult(
        `✅ Proof generated!\n\nTime: ${duration}ms\nInputs: ${proofResult.inputs.join(
          ", "
        )}\nResult: ${parseInt(inputA) * parseInt(inputB)}`
      );
    } catch (error) {
      setResult(`❌ Error: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyProof = async () => {
    if (!proof) {
      setResult("❌ Generate a proof first!");
      return;
    }

    setLoading(true);

    try {
      let path: string = zkeyPath;
      if (!path) {
        path = await loadZkey();
      }

      const proofLib: CircomProofLib = {
        proofLib: ProofLibOption.Rapidsnark,
      };

      const startTime = Date.now();
      const isValid = await verifyCircomProof(
        normalizePathForNative(path),
        proof,
        proofLib
      );
      const endTime = Date.now();
      const duration = endTime - startTime;

      if (isValid) {
        setResult(
          `✅ Verification PASSED!\n\nTime: ${duration}ms\n${inputA} × ${inputB} = ${
            parseInt(inputA) * parseInt(inputB)
          }`
        );
      } else {
        setResult(`❌ Verification FAILED!\n\nTime: ${duration}ms`);
      }
    } catch (error) {
      setResult(`❌ Verify error: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>🔐 ZK Multiplication</Text>
      <Text style={styles.subtitle}>Mopro + RapidSnark</Text>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Number A:</Text>
        <TextInput
          style={styles.input}
          value={inputA}
          onChangeText={setInputA}
          keyboardType="numeric"
          placeholder="Enter first number"
          placeholderTextColor="#666"
        />
      </View>

      <View style={styles.inputContainer}>
        <Text style={styles.label}>Number B:</Text>
        <TextInput
          style={styles.input}
          value={inputB}
          onChangeText={setInputB}
          keyboardType="numeric"
          placeholder="Enter second number"
          placeholderTextColor="#666"
        />
      </View>

      <TouchableOpacity
        style={[styles.button, styles.generateButton]}
        onPress={handleGenerateProof}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#000" />
        ) : (
          <Text style={styles.buttonText}>Generate Proof</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.button,
          styles.verifyButton,
          !proof && styles.buttonDisabled,
        ]}
        onPress={handleVerifyProof}
        disabled={loading || !proof}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={[styles.buttonText, { color: "#fff" }]}>
            Verify Proof
          </Text>
        )}
      </TouchableOpacity>

      {result ? (
        <View style={styles.resultContainer}>
          <Text style={styles.resultText}>{result}</Text>
        </View>
      ) : null}

      {proof ? (
        <View style={styles.proofContainer}>
          <Text style={styles.proofTitle}>Proof (JSON)</Text>
          <ScrollView horizontal={true}>
            <Text style={styles.codeText}>
              {JSON.stringify(proof, null, 2)}
            </Text>
          </ScrollView>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: "#0f0f23",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#00ff41",
    marginBottom: 8,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "#888",
    marginBottom: 40,
  },
  inputContainer: {
    width: "100%",
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    color: "#00ff41",
    marginBottom: 8,
    fontWeight: "600",
  },
  input: {
    backgroundColor: "#1a1a2e",
    color: "#fff",
    padding: 15,
    borderRadius: 8,
    fontSize: 18,
    borderWidth: 1,
    borderColor: "#00ff41",
  },
  button: {
    width: "100%",
    padding: 18,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 15,
  },
  generateButton: {
    backgroundColor: "#00ff41",
  },
  verifyButton: {
    backgroundColor: "#0066ff",
  },
  buttonDisabled: {
    backgroundColor: "#333",
    opacity: 0.5,
  },
  buttonText: {
    color: "#000",
    fontSize: 18,
    fontWeight: "bold",
  },
  resultContainer: {
    width: "100%",
    backgroundColor: "#1a1a2e",
    padding: 20,
    borderRadius: 8,
    marginTop: 20,
    borderWidth: 1,
    borderColor: "#00ff41",
  },
  proofContainer: {
    width: "100%",
    backgroundColor: "#0d0d1a",
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#0044aa",
  },
  proofTitle: {
    color: "#66aaff",
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
  },
  codeText: {
    color: "#cce3ff",
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace" }),
    fontSize: 12,
  },
  resultText: {
    color: "#00ff41",
    fontSize: 14,
    lineHeight: 20,
  },
});
