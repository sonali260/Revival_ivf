# Revival_ivf 
 # REVIVAL IVF: AI-Assisted Embryo Selection & Clinical Management Platform

> A full-stack deep learning & clinical decision-support platform that grades IVF blastocyst images under the **Gardner system** (e.g., `4AA`), with **Grad-CAM** explainability, **OpenCV + LSTM** time-lapse analysis, **ReportLab** PDF reports, and **WebRTC** video telehealth.

## Key Features

### AI & Computer Vision Lab
- **Automated Gardner Grading:** Predicts **Expansion (EXP)**, **Inner Cell Mass (ICM)**, and **Trophectoderm (TE)** from microscopic blastocyst images.
- **6-Gate Microscopy Validation:** Rejects non-embryo uploads (portraits, UI screenshots, blank/low-res/high-saturation photos) using resolution, aspect ratio, RGB variance, HSV saturation, YCbCr skin-tone, and gradient-energy checks.
- **Grad-CAM Explainable AI:** Generates heatmap overlays highlighting regions influencing the model's prediction.
- **Uncertainty Detection:** Computes **Shannon predictive entropy** and **top-2 prediction margin** to flag borderline cases for manual embryologist review.
- **Time-Lapse Incubator Analysis:** Extracts frames from time-lapse videos via **OpenCV** (`cv2.VideoCapture`), runs per-frame **EfficientNet-B0 + Temporal LSTM** analysis, and tracks Day 1–7 developmental landmarks.
- **Single Embryo Transfer (SET) Ranking:** Compares a patient's embryos side-by-side and ranks the top candidate for transfer.
- **Clinical PDF Reports:** Generates downloadable A4 reports via **ReportLab** with patient/embryo metadata, original + Grad-CAM images, developmental timeline, sampled frames, and doctor notes.

### Doctor & Patient Portals
- **Doctor Portal:** Patient management, AI embryo upload & analysis, embryo gallery, comparison, Day 1–7 timeline, time-lapse lab, treatment milestones, follow-up reminders, doctor notes, analytics, PDF reports, and telehealth.
- **Patient Portal:** Appointments, medication schedules, clinical summaries, **Patient Copilot** (with strict confidentiality guard), and **WebRTC** video consultations with live persistent chat.
- **Security:** Role-based access control (`doctor` / `patient`), **JWT** (`HS256`) authentication, **bcrypt** password hashing, and audit logging.
---

## System Architecture

Three-tier architecture: **Next.js 16 (TypeScript)** frontend, **FastAPI (Python)** backend with PyTorch/OpenCV/ReportLab services, and **SQLite** (14 tables via SQLAlchemy).

## Model & Evaluation Results

| Item | Details |
|---|---|
| **Dataset** | Kromp et al., *Scientific Data*, vol. 10, 271 (2023) — 2,344 PNG blastocyst micrographs |
| **Training Set** | 2,044 images (`Gardner_train_silver.csv`) |
| **Test Set** | 300 expert-panel consensus images (`Gardner_test_gold_onlyGardnerScores.csv`) |
| **Offline Model** | ImageNet-pretrained **ResNet-18** with shared `256`-dim layer + 3 classification heads (`EXP`, `ICM`, `TE`) |
| **Backend Model** | **EfficientNet-B0** (`revival_ivf_final_efficientnet.pth`) + **Temporal LSTM** (`hidden_size=256`) |

**Verified Gold-Set Baseline Accuracy (`test_results.csv`):**

| Grading Head | Test Images | Accuracy |
|---|---|---|
| **Expansion (EXP)** | 298 | **81.21%** |
| **Inner Cell Mass (ICM)** | 238 | **65.13%** |
| **Trophectoderm (TE)** | 234 | **57.69%** |
---

## Tech Stack

| Layer | Technologies |
|---|---|
| **AI / ML** | Python, PyTorch, torchvision, OpenCV, scikit-learn, pandas, NumPy, Pillow |
| **Backend** | FastAPI, Uvicorn, SQLAlchemy, SQLite, python-jose (JWT), bcrypt, ReportLab |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, lucide-react, WebRTC |

---

## Project Structure

```text
revival_ivf/
├── ai/                     # Dataset CSVs, ResNet-18 training/testing scripts, results
├── backend/                # FastAPI server (main.py, ai_model.py, timelapse_service.py, models.py, auth.py)
├── frontend/               # Next.js 16 Doctor & Patient portals + WebRTC telehealth
├── app/                    # Standalone time-lapse prototype (FastAPI + vanilla JS)
├── ml/                     # EmbryoTemporalModel (EfficientNet-B0 + LSTM)
├── start-network-app.ps1   # One-click Windows launcher (ports 8001 & 3000)
└── start-network-app.bat
```

---
## Technical Deep Dive & Engineering Theory

### 1. Multi-Task Transfer Learning (Gardner Grading)
Instead of training three separate CNNs for **Expansion (EXP)**, **Inner Cell Mass (ICM)**, and **Trophectoderm (TE)**, the system uses a **shared convolutional backbone** (ResNet-18 / EfficientNet-B0) with **three parallel classification heads**:
- **Why Transfer Learning?** Medical microscopy datasets are relatively small (2,044 training images). Initializing with ImageNet-pretrained weights provides low-level edge, texture, and morphology detectors, preventing overfitting while accelerating convergence.
- **Why Multi-Task Learning?** EXP, ICM, and TE are morphologically coupled features of the same blastocyst. Sharing a common representation ($h \in \mathbb{R}^{256}$ or $\mathbb{R}^{1280}$) acts as an inductive bias that regularizes the network and reduces inference latency by $3\times$.
- **Joint Loss:**
  $$\mathcal{L}_{\text{total}} = \frac{1}{3}\left(\mathcal{L}_{\text{EXP}} + \mathcal{L}_{\text{ICM}} + \mathcal{L}_{\text{TE}}\right)$$

### 2. Handling Severe Class Imbalance
In clinical embryology datasets, rare grades (e.g., `ICM=2` with 16 samples vs. `ICM=0` with 1,305 samples) cause standard Cross-Entropy to collapse toward majority classes.
- **Square-Root Inverse-Frequency Weighting:** Instead of raw $1/n_c$ weights (which explode to $>30\times$ and destabilize gradients), the weighted pipeline (`ai/test.py`) uses dampened weights:
  $$w_c = \text{clip}\left(\frac{1/\sqrt{n_c}}{\text{mean}(1/\sqrt{n})},\ 0.50,\ 5.00\right)$$
- Combined with **Label Smoothing ($\epsilon = 0.05$)**, **Gradient Norm Clipping ($\text{max\_norm}=2.0$)**, and **ReduceLROnPlateau** monitoring **Macro-F1** (rather than raw accuracy, which hides minority-class failure).

### 3. Explainable AI via Grad-CAM
Clinicians cannot trust black-box predictions. **Gradient-weighted Class Activation Mapping (Grad-CAM)** localizes which cellular regions drove the prediction:
1. Forward-pass the image and capture activations $A^k$ from the final convolutional block (`backbone.features[-1]` in EfficientNet-B0).
2. Backpropagate the target class score $y^c$ to obtain gradients $\frac{\partial y^c}{\partial A^k}$.
3. Global-average-pool gradients to compute channel importance weights:
   $$\alpha_k^c = \frac{1}{Z}\sum_i\sum_j \frac{\partial y^c}{\partial A_{ij}^k}$$
4. Compute the ReLU-rectified heatmap $L_{\text{Grad-CAM}}^c = \text{ReLU}\left(\sum_k \alpha_k^c A^k\right)$, upsample bilinearly, and alpha-blend over the original micrograph.

### 4. Uncertainty Quantification & Human-in-the-Loop Safety
A high-stakes clinical tool must know when it is uncertain. For any predicted probability distribution $p$:
- **Shannon Predictive Entropy:**
  $$H(p) = -\sum_i p_i \log_2(p_i)$$
- **Top-2 Prediction Margin:** $\Delta p = p_{(1)} - p_{(2)}$.
- **Clinical Guardrail:** If $\Delta p < 0.20$ or $H(p) > 1.25$, the system automatically flags `manual_review_required = True`, prompting an embryologist to inspect the specimen.

### 5. Domain-Specific Computer Vision Pre-Screening
Before running deep learning inference, a **6-gate deterministic CV filter** prevents out-of-distribution (OOD) garbage-in/garbage-out failures:
- **Optical & Chromatic Checks:** Enforces minimum resolution ($\ge 90\times 90$), microscopy aspect ratio ($0.68\text{–}1.48$), RGB variance ($\ge 10.0$), and low HSV saturation (brightfield/Hoffman/DIC microscopy is near-monochromatic).
- **Artifact & Portrait Rejection:** Uses YCbCr skin-tone clustering to reject human faces, horizontal flat-run detection to reject UI screenshots, and center-vs-corner gradient energy ratios to verify a centered cellular specimen.
- **Focus Scoring:** Evaluates optical sharpness via the **variance of the discrete 2D Laplacian** ($\text{Var}(\nabla^2 I)$).

### 6. Spatio-Temporal Modeling for Time-Lapse Videos
Static grading misses developmental kinetics. The time-lapse pipeline extracts frames via **OpenCV** (`cv2.VideoCapture`), encodes each frame into a **1,280-dim EfficientNet-B0** embedding, and feeds the sequence $(1, T, 1280)$ into a **256-unit LSTM** to capture morphological progression and frame-to-frame **L2 feature deltas** ($\|f_t - f_{t-1}\|_2$).

### 7. Security & Real-Time Telehealth Architecture
- **Zero-Trust Patient Confidentiality:** Role-based access control (**JWT HS256** + **bcrypt** per-user salted hashes) strictly isolates clinical embryology data from patient endpoints, backed by an `audit_logs` table.
- **Peer-to-Peer WebRTC Telehealth:** Uses native browser `RTCPeerConnection` with Google STUN servers for encrypted P2P audio/video/screen-sharing, paired with HTTP-polled SDP/ICE signaling and SQLite-persisted consultation chat.

## How to Run

### Option 1: One-Click Launcher (Windows)
```powershell
.\start-network-app.ps1
```

### Option 2: Manual Setup

**1. Backend (Port 8001)**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001
```

**2. Frontend (Port 3000)**
```bash
cd frontend
npm install
npm run dev -- --hostname 0.0.0.0 --port 3000
```

Open `http://localhost:3000` in your browser.
