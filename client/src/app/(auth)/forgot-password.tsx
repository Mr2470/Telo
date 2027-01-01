import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

const API_URL = "http://194.48.198.64:8080";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  async function submit() {
    setBusy(true);
    try {
      const response = sent
        ? await fetch(`${API_URL}/verify-forgotten-password-email`, {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,code,new_password:password})})
        : await fetch(`${API_URL}/forget-password?email=${encodeURIComponent(email)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Request failed");
      if (!sent) setSent(true);
      else Alert.alert("Password changed", "You can now sign in with your new password.");
    } catch (error) {
      Alert.alert("Password recovery", error instanceof Error ? error.message : "Could not complete the request.");
    } finally { setBusy(false); }
  }
  return <View style={styles.page}>
    <Text style={styles.title}>Reset password</Text>
    <TextInput style={styles.input} placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
    {sent && <><TextInput style={styles.input} placeholder="Email code" keyboardType="number-pad" value={code} onChangeText={setCode} /><TextInput style={styles.input} placeholder="New password" secureTextEntry value={password} onChangeText={setPassword} /></>}
    <Pressable disabled={busy} onPress={submit} style={styles.button}><Text style={styles.buttonText}>{busy ? "Please wait…" : sent ? "Change password" : "Send code"}</Text></Pressable>
  </View>;
}

const styles = StyleSheet.create({page:{flex:1,backgroundColor:"#0C0B0F",padding:24,justifyContent:"center"},title:{fontSize:28,color:"white",fontWeight:"700",marginBottom:20},input:{backgroundColor:"#292932",color:"white",padding:15,borderRadius:12,marginBottom:12},button:{backgroundColor:"#7627FF",padding:15,borderRadius:12,alignItems:"center"},buttonText:{color:"white",fontWeight:"700"}});
