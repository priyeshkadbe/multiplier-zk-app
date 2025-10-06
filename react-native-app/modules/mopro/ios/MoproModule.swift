import ExpoModulesCore
import moproFFI

func convertCircomProof(proof: CircomProof) -> ExpoProof {
    let a = ExpoG1()
    a.x = proof.a.x
    a.y = proof.a.y
    a.z = proof.a.z
    
    let b = ExpoG2()
    b.x = proof.b.x
    b.y = proof.b.y
    b.z = proof.b.z
    
    let c = ExpoG1()
    c.x = proof.c.x
    c.y = proof.c.y
    c.z = proof.c.z
    
    let expoProof = ExpoProof()
    expoProof.a = a
    expoProof.b = b
    expoProof.c = c
    expoProof.protocol = proof.protocol
    expoProof.curve = proof.curve
    
    return expoProof
}

func convertCircomProofResult(proofResult: ExpoCircomProofResult) -> CircomProofResult {
    guard let proof = proofResult.proof,
          let a = proof.a,
          let b = proof.b,
          let c = proof.c,
          let inputs = proofResult.inputs,
          let `protocol` = proof.protocol,
          let curve = proof.curve
    else {
        fatalError("Invalid proof result")
    }
    
    let g1a = G1(x: a.x ?? "0", y: a.y ?? "0", z: a.z ?? "1")
    let g2b = G2(x: b.x ?? ["1", "0"], y: b.y ?? ["1", "0"], z: b.z ?? ["1", "0"])
    let g1c = G1(x: c.x ?? "0", y: c.y ?? "0", z: c.z ?? "1")
    
    let circomProof = CircomProof(a: g1a, b: g2b, c: g1c, protocol: `protocol`, curve: curve)
    let circomProofResult = CircomProofResult(proof: circomProof, inputs: inputs)
    
    return circomProofResult
}

enum CircomError: Error {
    case circomProofGenerationFailed(String)
    case circomProofVerificationFailed(String)
}

public class MoproModule: Module {
    public func definition() -> ModuleDefinition {
        Name("Mopro")
        
        AsyncFunction("generateCircomProof") {
            (zkeyPath: String, circuitInputs: String, expoProofLib: ExpoCircomProofLib) -> ExpoCircomProofResult in
            do {
                let proofLib = expoProofLib.proofLib == .arkworks ? ProofLib.arkworks : ProofLib.rapidsnark
                let res = try generateCircomProof(
                    zkeyPath: zkeyPath,
                    circuitInputs: circuitInputs,
                    proofLib: proofLib
                )
                
                let result = ExpoCircomProofResult()
                result.inputs = res.inputs
                result.proof = convertCircomProof(proof: res.proof)
                return result
            } catch {
                throw CircomError.circomProofGenerationFailed(error.localizedDescription)
            }
        }
        
        AsyncFunction("verifyCircomProof") {
            (zkeyPath: String, proofResult: ExpoCircomProofResult, expoProofLib: ExpoCircomProofLib) -> Bool in
            do {
                let proofLib = expoProofLib.proofLib == .arkworks ? ProofLib.arkworks : ProofLib.rapidsnark
                let isValid = try verifyCircomProof(
                    zkeyPath: zkeyPath,
                    proofResult: convertCircomProofResult(proofResult: proofResult),
                    proofLib: proofLib
                )
                return isValid
            } catch {
                throw CircomError.circomProofVerificationFailed(error.localizedDescription)
            }
        }
    }
}
