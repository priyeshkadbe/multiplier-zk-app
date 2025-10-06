import MoproModule from './src/MoproModule';

export type G1 = {
  x: string;
  y: string;
  z: string;
};

export type G2 = {
  x: string[];
  y: string[];
  z: string[];
};

export type CircomProof = {
  a: G1;
  b: G2;
  c: G1;
  protocol: string;
  curve: string;
};

export type CircomProofResult = {
  proof: CircomProof;
  inputs: string[];
};

export enum ProofLibOption {
  Arkworks = 0,
  Rapidsnark = 1,
}

export type CircomProofLib = {
  proofLib: ProofLibOption;
};

export async function generateCircomProof(
  zkeyPath: string,
  circuitInputs: string,
  proofLib: CircomProofLib
): Promise<CircomProofResult> {
  return await MoproModule.generateCircomProof(zkeyPath, circuitInputs, proofLib);
}

export async function verifyCircomProof(
  zkeyPath: string,
  proofResult: CircomProofResult,
  proofLib: CircomProofLib
): Promise<boolean> {
  return await MoproModule.verifyCircomProof(zkeyPath, proofResult, proofLib);
}
