# ZK Multiplication Mobile App

A production-ready mobile application that generates and verifies zero-knowledge proofs for multiplication operations using Mopro, Circom, and RapidSnark on React Native with Expo.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [How It Works](#how-it-works)
- [Performance](#performance)
- [Troubleshooting](#troubleshooting)


---

## Overview

This project demonstrates how to build a mobile-native zero-knowledge proof application that:

- Proves knowledge of two numbers whose multiplication equals a public output
- Runs entirely on the mobile device (iOS/Android)
- Uses RapidSnark for fast proof generation (~21ms on Android emulator)
- Leverages Mopro toolkit for seamless mobile integration

**Use Case**: The circuit proves that you know two private numbers `a` and `b` such that `a × b = c`, without revealing the values of `a` or `b`.

---

## Architecture

### Technology Stack

```
┌─────────────────────────────────────┐
│   React Native (Expo Router)        │  ← UI Layer (TypeScript)
├─────────────────────────────────────┤
│   Expo Native Module (Swift/Kotlin) │  ← Bridge Layer
├─────────────────────────────────────┤
│   Mopro FFI (Rust + UniFFI)        │  ← FFI Layer
├─────────────────────────────────────┤
│   RapidSnark Prover (C++/Assembly)  │  ← Proof Generation
└─────────────────────────────────────┘
         ↓
    Circom Circuit (multiplier2.circom)
```

### Component Breakdown

1. **Circom Circuit**: Defines the mathematical constraints for multiplication
2. **Powers of Tau + zkey**: Cryptographic setup for Groth16 proving system
3. **Mopro**: Toolkit that wraps proving systems in Rust and generates mobile bindings
4. **RapidSnark**: High-performance C++ prover (10x faster than browser-based alternatives)
5. **Expo Native Module**: Bridge between React Native JavaScript and native code
6. **React Native App**: User interface for proof generation/verification

---

## Prerequisites

### Required Tools

| Tool | Version | Purpose |
|------|---------|---------|
| **Rust** | Latest stable | Compile Mopro FFI layer |
| **Node.js** | v18+ | JavaScript runtime |
| **Circom** | 0.5.46+ | Circuit compiler |
| **snarkjs** | Latest | Trusted setup & testing |
| **Mopro CLI** | Latest | Build native bindings |
| **Expo CLI** | Latest | React Native development |
| **Android Studio** | Latest | Android development |
| **Xcode** | 14+ (macOS only) | iOS development |

### Installation Commands

```bash
# 1. Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env

# 2. Install Node.js (using nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20

# 3. Install Circom
git clone https://github.com/iden3/circom.git
cd circom
cargo build --release
cargo install --path circom
cd ..

# 4. Install snarkjs
npm install -g snarkjs

# 5. Install Mopro CLI
cargo install mopro-cli

# 6. Verify installations
circom --version
snarkjs --version
mopro --version
node --version
cargo --version
```

---

## Project Structure

```
multiplier-zk-app/
├── circuits/
│   ├── multiplier2.circom          # Circuit definition
│   ├── multiplier2.r1cs             # Compiled constraint system
│   ├── multiplier2.wasm             # Witness generator (WASM)
│   ├── multiplier2_final.zkey       # Proving key (used by mobile app)
│   ├── verification_key.json        # Verification key
│   └── pot12_final.ptau             # Powers of Tau file
│
├── mopro-multiplier/
│   ├── src/                         # Rust FFI source code
│   ├── MoproiOSBindings/            # Generated iOS Swift bindings
│   ├── MoproAndroidBindings/        # Generated Android Kotlin bindings
│   ├── Cargo.toml                   # Rust dependencies
│   ├── Config.toml                  # Mopro build configuration
│   └── mopro-config.toml            # Circuit configuration
│
└── react-native-app/
    ├── app/(tabs)/index.tsx         # Main app screen
    ├── assets/
    │   └── multiplier2_final.zkey   # zkey bundled with app
    ├── modules/mopro/
    │   ├── ios/
    │   │   ├── MoproiOSBindings/    # iOS bindings (copied)
    │   │   ├── MoproType.swift      # Type definitions
    │   │   ├── MoproModule.swift    # Native module
    │   │   └── Mopro.podspec        # CocoaPods spec
    │   ├── android/
    │   │   └── src/main/
    │   │       ├── jniLibs/         # Native libraries
    │   │       └── java/
    │   │           ├── expo/modules/mopro/
    │   │           │   ├── MoproType.kt
    │   │           │   └── MoproModule.kt
    │   │           └── uniffi/mopro/
    │   │               └── mopro.kt # Generated bindings
    │   └── index.ts                 # TypeScript API
    ├── metro.config.js              # Metro bundler config
    └── package.json
```

---

## Setup Instructions

### Phase 1: Create and Compile Circuit

**Why**: Circom circuits define the mathematical constraints for your ZK proof. The circuit must be compiled into a constraint system (R1CS) that can be proven.

```bash
# Create project directory
mkdir multiplier-zk-app && cd multiplier-zk-app
mkdir circuits && cd circuits

# Create multiplier2.circom
cat > multiplier2.circom << 'EOF'
template Multiplier2() {
    signal input a;
    signal input b;
    signal output c;
    
    c <== a * b;
}

component main = Multiplier2();
EOF

# Compile circuit
circom multiplier2.circom --r1cs --wasm --sym --c
```

**Output Files**:
- `multiplier2.r1cs`: Rank-1 Constraint System (the actual constraints)
- `multiplier2.wasm`: WebAssembly witness generator
- `multiplier2.sym`: Symbol table for debugging

### Phase 2: Trusted Setup

**Why**: Groth16 requires a trusted setup ceremony to generate proving and verification keys. This involves two phases: Powers of Tau (circuit-agnostic) and Phase 2 (circuit-specific).

```bash
# Generate Powers of Tau (circuit-agnostic ceremony)
snarkjs powersoftau new bn128 12 pot12_0000.ptau -v
snarkjs powersoftau contribute pot12_0000.ptau pot12_0001.ptau --name="First contribution" -v
snarkjs powersoftau prepare phase2 pot12_0001.ptau pot12_final.ptau -v

# Generate circuit-specific proving key (zkey)
snarkjs groth16 setup multiplier2.r1cs pot12_final.ptau multiplier2_0000.zkey
snarkjs zkey contribute multiplier2_0000.zkey multiplier2_final.zkey --name="1st Contributor" -v

# Export verification key
snarkjs zkey export verificationkey multiplier2_final.zkey verification_key.json
```

**Critical File**: `multiplier2_final.zkey` - This will be bundled with your mobile app.

**Security Note**: In production, the trusted setup should involve multiple independent contributors. Each contributor adds entropy, and as long as ONE contributor is honest and destroys their toxic waste, the setup is secure.

### Phase 3: Initialize Mopro

**Why**: Mopro wraps ZK proving systems in Rust and uses UniFFI to generate native mobile bindings. This eliminates the need to manually write JNI (Android) or bridging code (iOS).

```bash
cd ..  # Back to project root

# Install Mopro CLI
cargo install mopro-cli

# Initialize Mopro project
mopro init
# Project name: mopro-multiplier
# Select adapter: circom

cd mopro-multiplier
```

**Configure `mopro-config.toml`**:

```toml
[project]
name = "mopro-multiplier"
version = "0.1.0"

[[circom]]
name = "multiplier2"
circuit_dir = "../circuits"
circuit_file = "multiplier2.circom"
zkey_file = "../circuits/multiplier2_final.zkey"
wasm_file = "../circuits/multiplier2.wasm"

[build]
ios = true
android = true
web = false

[prover]
backend = "rapidsnark"  # Use RapidSnark for 10x performance boost
```

**Update `Config.toml`**:

```toml
build_mode = ""
target_adapters = ["circom"]
target_platforms = ["ios", "android"]
ios = []
android = []
auto_update = false
[update]
```

### Phase 4: Build Mopro Bindings

**Why**: This step compiles the Rust FFI layer and generates Swift (iOS) and Kotlin (Android) bindings using UniFFI. The bindings expose the proof generation functions to native code.

```bash
# Build bindings
mopro build

# This generates:
# - MoproiOSBindings/MoproBindings.xcframework
# - MoproAndroidBindings/jniLibs/ (ARM64, x86, etc.)
# - MoproAndroidBindings/uniffi/mopro/mopro.kt
```

**What happens**:
1. Rust code is compiled for iOS (aarch64-apple-ios)
2. Rust code is cross-compiled for Android (multiple architectures)
3. UniFFI generates language bindings from Rust function signatures
4. RapidSnark C++ code is compiled and linked

### Phase 5: Create Expo React Native App

**Why**: Expo simplifies React Native development with a managed workflow, built-in native modules, and easy builds.

```bash
cd ..  # Back to project root

# Create Expo app
npx create-expo-app@latest react-native-app
cd react-native-app

# Create native module
npx create-expo-module --local mopro
```

### Phase 6: Integrate Mopro Bindings

**Why**: The native module acts as a bridge between JavaScript and the native Rust/C++ proving code. We need to copy the bindings and create wrapper code.

#### 6.1 Copy Bindings

```bash
# Copy iOS bindings
cp -r ../mopro-multiplier/MoproiOSBindings modules/mopro/ios/

# Copy Android bindings
cp -r ../mopro-multiplier/MoproAndroidBindings/jniLibs modules/mopro/android/src/main/
cp -r ../mopro-multiplier/MoproAndroidBindings/uniffi modules/mopro/android/src/main/java/
```

#### 6.2 Configure iOS Module

**`modules/mopro/ios/Mopro.podspec`**:

```ruby
Pod::Spec.new do |s|
  s.name           = 'Mopro'
  s.version        = '1.0.0'
  s.summary        = 'Mopro ZK Proving Module'
  s.description    = 'Native module for ZK proof generation'
  s.author         = ''
  s.homepage       = 'https://zkmopro.org'
  s.platforms      = { :ios => '13.4', :tvos => '13.4' }
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.vendored_frameworks = 'MoproiOSBindings/MoproBindings.xcframework'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
```

**`modules/mopro/ios/MoproType.swift`** - Type definitions that match Rust structs.

**`modules/mopro/ios/MoproModule.swift`** - Implements proof generation/verification functions.

#### 6.3 Configure Android Module

**`modules/mopro/android/build.gradle`** - Add JNA dependency:

```gradle
dependencies {
  implementation("net.java.dev.jna:jna:5.13.0@aar")
}
```

**Why JNA?**: Java Native Access allows Kotlin code to call native libraries without writing JNI code.

**`modules/mopro/android/src/main/java/expo/modules/mopro/MoproType.kt`** - Kotlin data classes.

**`modules/mopro/android/src/main/java/expo/modules/mopro/MoproModule.kt`** - Native module implementation.

#### 6.4 TypeScript API

**`modules/mopro/index.ts`**:

```typescript
export async function generateCircomProof(
  zkeyPath: string,
  circuitInputs: string,
  proofLib: CircomProofLib
): Promise<CircomProofResult>;

export async function verifyCircomProof(
  zkeyPath: string,
  proofResult: CircomProofResult,
  proofLib: CircomProofLib
): Promise<boolean>;
```

### Phase 7: Bundle Assets

**Why**: The zkey file must be packaged with the app. Metro bundler needs to recognize `.zkey` as a valid asset type.

```bash
# Copy zkey to assets
cp ../circuits/multiplier2_final.zkey assets/

# Install dependencies
npx expo install expo-asset expo-file-system
```

**Create `metro.config.js`**:

```javascript
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('zkey');

module.exports = config;
```

**Why**: Without this, Metro won't bundle `.zkey` files, causing runtime "file not found" errors.

### Phase 8: Build the UI

**`app/(tabs)/index.tsx`** - Implements the proof generation/verification UI.

**Key Implementation Details**:

1. **Asset Loading**: 
   ```typescript
   import multiplierZkey from "../../assets/multiplier2_final.zkey";
   const asset = Asset.fromModule(multiplierZkey);
   ```
   
2. **File System Copy**: The zkey must be copied from the app bundle to the document directory because the native code expects a file path, not a URI.

3. **Proof Generation**:
   ```typescript
   const proofResult = await generateCircomProof(
     zkeyPath,
     JSON.stringify({ a: "3", b: "5" }),
     { proofLib: ProofLibOption.Rapidsnark }
   );
   ```

### Phase 9: Build and Run

```bash
# Set Android environment
export ANDROID_HOME=~/Library/Android/sdk

# Build and run on Android
npm run android

# Or iOS
npm run ios
```

---

## How It Works

### Proof Generation Flow

```
1. User inputs a=3, b=5
   ↓
2. React Native calls generateCircomProof()
   ↓
3. Expo module bridges to Swift/Kotlin
   ↓
4. Native code calls Rust FFI via UniFFI
   ↓
5. Rust calls RapidSnark C++ prover
   ↓
6. Witness generation: compute internal signals
   ↓
7. Proof generation: compute polynomial commitments
   ↓
8. Return proof { a: G1, b: G2, c: G1 } + public inputs
   ↓
9. Display result in UI (21ms on Android)
```

### Proof Verification Flow

```
1. User clicks "Verify Proof"
   ↓
2. React Native calls verifyCircomProof()
   ↓
3. Native code loads verification key
   ↓
4. Verify pairing equation: e(A,B) = e(α,β) · e(C,δ) · ...
   ↓
5. Return true/false
   ↓
6. Display result (152ms on Android)
```

### Why Each Component is Required

| Component | Purpose | Why Required |
|-----------|---------|--------------|
| **Circom** | Circuit definition | Defines what you're proving (multiplication) |
| **R1CS** | Constraint system | Mathematical representation of the circuit |
| **Powers of Tau** | Universal setup | Provides cryptographic randomness for all circuits |
| **zkey** | Circuit-specific key | Contains proving parameters for this specific circuit |
| **Rust** | FFI layer | Bridges native code with high-level languages safely |
| **UniFFI** | Binding generator | Automatically generates Swift/Kotlin from Rust |
| **RapidSnark** | Prover | Fast C++/assembly implementation (10x faster) |
| **Expo Native Module** | JS ↔ Native bridge | Allows React Native to call native functions |
| **Metro config** | Asset bundler | Includes .zkey files in app bundle |

---

## Performance

### Benchmark Results (Android Emulator)

| Operation | Time | Notes |
|-----------|------|-------|
| Proof Generation | 21ms | Using RapidSnark |
| Proof Verification | 152ms | Pairing-based verification |
| Asset Loading | ~50ms | First time only |

### Performance Comparison

| Prover | Proof Time | Notes |
|--------|------------|-------|
| **RapidSnark** | 21ms | C++/assembly, mobile-optimized |
| **Arkworks** | ~200ms | Pure Rust implementation |
| **snarkjs (browser)** | ~2000ms | JavaScript, for comparison |

**Why RapidSnark is faster**:
- Hand-optimized C++ and assembly
- Uses ADX CPU extensions
- Parallelized FFT computations
- No garbage collection overhead

---

## Troubleshooting

### Common Issues

#### 1. "Cannot find module '@/assets/multiplier2_final.zkey'"

**Solution**: Add `.zkey` to Metro config:

```javascript
// metro.config.js
config.resolver.assetExts.push('zkey');
```

#### 2. "The zkey file was not found at path: file:///..."

**Solution**: Change import to:

```typescript
import * as FileSystem from "expo-file-system";  // Not /legacy
```

#### 3. iOS build fails with "MoproBindings.xcframework not found"

**Solution**: Verify bindings were copied:

```bash
ls modules/mopro/ios/MoproiOSBindings/
```

#### 4. Android build fails with "uniffi not found"

**Solution**: Check directory structure:

```bash
ls modules/mopro/android/src/main/java/uniffi/mopro/
```

#### 5. Proof generation fails with "invalid witness length"

**Cause**: Circuit inputs don't match the circuit definition.

**Solution**: Verify input format:

```typescript
// Correct
const inputs = { a: "3", b: "5" };

// Incorrect
const inputs = { x: "3", y: "5" };  // Wrong field names
```


