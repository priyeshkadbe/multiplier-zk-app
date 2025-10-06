package expo.modules.mopro

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.exception.CodedException
import java.io.File
import uniffi.mopro.*

fun convertCircomProof(proof: CircomProof): ExpoProof {
    val a = ExpoG1(proof.a.x, proof.a.y, proof.a.z)
    val b = ExpoG2(proof.b.x, proof.b.y, proof.b.z)
    val c = ExpoG1(proof.c.x, proof.c.y, proof.c.z)
    return ExpoProof(a, b, c, proof.protocol, proof.curve)
}

fun convertCircomProofResult(proofResult: ExpoCircomProofResult): CircomProofResult {
    val g1a = G1(
        proofResult.proof?.a?.x ?: "0",
        proofResult.proof?.a?.y ?: "0",
        proofResult.proof?.a?.z ?: "1"
    )
    val g2b = G2(
        proofResult.proof?.b?.x ?: listOf("1", "0"),
        proofResult.proof?.b?.y ?: listOf("1", "0"),
        proofResult.proof?.b?.z ?: listOf("1", "0")
    )
    val g1c = G1(
        proofResult.proof?.c?.x ?: "0",
        proofResult.proof?.c?.y ?: "0",
        proofResult.proof?.c?.z ?: "1"
    )
    
    val circomProof = CircomProof(
        g1a, g2b, g1c,
        proofResult.proof?.protocol ?: "groth16",
        proofResult.proof?.curve ?: "bn128"
    )
    
    return CircomProofResult(circomProof, proofResult.inputs ?: listOf("0"))
}

class MoproModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("Mopro")
        
        AsyncFunction("generateCircomProof") { 
            zkeyPath: String, 
            circuitInputs: String, 
            expoProofLib: ExpoCircomProofLib ->
            try {
                val file = File(zkeyPath)
                if (!file.exists()) {
                    throw CodedException(
                        "ZkeyFileNotFound",
                        "The zkey file was not found at path: $zkeyPath",
                        null
                    )
                }
                
                val proofLib = if (expoProofLib.proofLib == ProofLibOption.arkworks) {
                    ProofLib.ARKWORKS
                } else {
                    ProofLib.RAPIDSNARK
                }
                
                val res = generateCircomProof(file.absolutePath, circuitInputs, proofLib)
                ExpoCircomProofResult(convertCircomProof(res.proof), res.inputs)
            } catch (e: Exception) {
                throw CodedException(
                    "GenerateProofFailed",
                    "Error during proof generation: ${e.message}",
                    e
                )
            }
        }
        
        AsyncFunction("verifyCircomProof") { 
            zkeyPath: String, 
            proofResult: ExpoCircomProofResult, 
            expoProofLib: ExpoCircomProofLib ->
            try {
                val file = File(zkeyPath)
                if (!file.exists()) {
                    throw CodedException(
                        "ZkeyFileNotFound",
                        "The zkey file was not found at path: $zkeyPath",
                        null
                    )
                }
                
                val proofLib = if (expoProofLib.proofLib == ProofLibOption.arkworks) {
                    ProofLib.ARKWORKS
                } else {
                    ProofLib.RAPIDSNARK
                }
                
                verifyCircomProof(
                    file.absolutePath,
                    convertCircomProofResult(proofResult),
                    proofLib
                )
            } catch (e: Exception) {
                throw CodedException(
                    "VerifyProofFailed",
                    "Error during proof verification: ${e.message}",
                    e
                )
            }
        }
    }
}
