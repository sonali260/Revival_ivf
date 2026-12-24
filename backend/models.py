from sqlalchemy import Column, Integer, String, Date, Text, Float
from database import Base
class Patient(Base):
    __tablename__ = "patients"

    # -----------------------------------------------------
    # BASIC INFORMATION
    # -----------------------------------------------------

    id = Column(Integer, primary_key=True, index=True)

    # Set when a doctor creates the patient from the doctor portal.
    # Self-registered patients can remain unassigned.
    doctor_id = Column(Integer, nullable=True, index=True)

    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)

    dob = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False)
    blood_group = Column(String(10))

    phone = Column(String(20), unique=True, nullable=False)
    email = Column(String(150), unique=True, nullable=False)

    country = Column(String(100))
    state = Column(String(100))
    city = Column(String(100))
    address = Column(Text)

    password = Column(String(255), nullable=False)

    # =====================================================
    # MEDICAL HISTORY
    # =====================================================

    medical_history = Column(Text)

    current_problems = Column(Text)

    previous_surgeries = Column(Text)

    chronic_conditions = Column(Text)

    allergies = Column(Text)

    current_medications = Column(Text)

    family_medical_history = Column(Text)

    ongoing_treatments = Column(Text)

    # =====================================================
    # IVF / FERTILITY HISTORY
    # =====================================================

    previous_ivf_history = Column(Text)

    previous_pregnancy_history = Column(Text)

    infertility_duration = Column(String(100))

    infertility_cause = Column(Text)

    menstrual_history = Column(Text)

    fertility_treatment_history = Column(Text)

    # =====================================================
    # DOCTOR NOTES
    # =====================================================

    doctor_notes = Column(Text)

    # =====================================================
    # EMERGENCY CONTACT
    # =====================================================

    emergency_contact_name = Column(String(150))

    emergency_contact_phone = Column(String(30))


# =========================================================
# DOCTOR
# =========================================================

class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)

    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)

    specialization = Column(String(150))

    phone = Column(String(20), unique=True, nullable=False)
    email = Column(String(150), unique=True, nullable=False)

    password = Column(String(255), nullable=False)


# =========================================================
# EMBRYO
# =========================================================

class Embryo(Base):
    __tablename__ = "embryos"

    id = Column(Integer, primary_key=True, index=True)

    patient_id = Column(Integer, nullable=False)

    doctor_id = Column(Integer, nullable=False)

    image_path = Column(String(500), nullable=False)

    status = Column(
        String(50),
        default="uploaded"
    )

    embryo_grade = Column(
        String(50),
        nullable=True
    )

    confidence = Column(
        String(50),
        nullable=True
    )

    implantation_chance = Column(
        String(50),
        nullable=True
    )

    video_path = Column(
        String(500),
        nullable=True
    )


# =========================================================
# EMBRYO DEVELOPMENTAL SEQUENCE (DAY 1 - DAY 6/7)
# =========================================================

class EmbryoDevelopmentStage(Base):
    __tablename__ = "embryo_development_stages"

    id = Column(Integer, primary_key=True, index=True)
    embryo_id = Column(Integer, nullable=False, index=True)
    day_number = Column(Integer, nullable=False)  # 1 to 6
    approx_day = Column(String(50), nullable=False)  # "Day 1", "Day 2", etc.
    stage_name = Column(String(200), nullable=False)  # "Fertilization and pronuclear observation"
    stage_label = Column(String(100), nullable=False)  # "Zygote", "Cleavage", "8 cell", "Morula", "Blastocyst", "Expanded"
    hours = Column(Float, nullable=False)  # e.g. 18.2, 26.4, 54.2, 81.6, 112.0, 120.5
    capture_time = Column(String(100), nullable=True)  # capture time string or timestamp
    image_path = Column(String(500), nullable=False)  # path to image file
    notes = Column(Text, nullable=True)
    ai_metrics = Column(Text, nullable=True)  # JSON or summary text
    created_at = Column(String(50), nullable=True)


# =========================================================
# APPOINTMENT
# =========================================================

class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, nullable=False, index=True)
    doctor_id = Column(Integer, nullable=True, index=True)

    appointment_date = Column(String(50), nullable=False)
    time_slot = Column(String(50), nullable=False)
    appointment_type = Column(String(150), nullable=False)
    status = Column(String(50), default="Scheduled")

    notes = Column(Text, nullable=True)
    doctor_notes = Column(Text, nullable=True)
    created_at = Column(String(50), nullable=True)


# =========================================================
# TIME-LAPSE SESSION & EXTRACTED FRAMES
# =========================================================

class TimeLapseSession(Base):
    __tablename__ = "timelapse_sessions"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, nullable=False, index=True)
    embryo_id = Column(Integer, nullable=False, index=True)
    doctor_id = Column(Integer, nullable=False, index=True)

    development_start_day = Column(Integer, default=1)
    culture_start_time = Column(String(100), nullable=True)
    upload_type = Column(String(50), default="video")

    video_filename = Column(String(255), nullable=True)
    video_path = Column(String(500), nullable=True)
    file_size_bytes = Column(Integer, default=0)

    video_fps = Column(Float, default=0.0)
    video_duration_sec = Column(Float, default=0.0)
    frame_interval_sec = Column(Float, default=60.0)
    total_frames_extracted = Column(Integer, default=0)

    ai_grade = Column(String(50), nullable=True)
    ai_confidence = Column(String(50), nullable=True)
    temporal_score = Column(Float, nullable=True)
    temporal_stage_prediction = Column(String(100), nullable=True)
    temporal_model_status = Column(String(255), nullable=True)
    temporal_summary = Column(Text, nullable=True)

    doctor_observations = Column(Text, nullable=True)
    final_clinical_review = Column(Text, nullable=True)
    status = Column(String(50), default="processed")
    created_at = Column(String(50), nullable=True)


class TimeLapseFrame(Base):
    __tablename__ = "timelapse_frames"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, nullable=False, index=True)
    embryo_id = Column(Integer, nullable=False, index=True)

    frame_number = Column(Integer, nullable=False)
    video_timestamp_sec = Column(Float, nullable=False)
    capture_timestamp = Column(String(100), nullable=True)
    developmental_hours = Column(Float, nullable=False)

    file_path = Column(String(500), nullable=False)
    image_url = Column(String(500), nullable=False)

    predicted_grade = Column(String(50), nullable=True)
    exp_grade = Column(String(20), nullable=True)
    icm_grade = Column(String(20), nullable=True)
    te_grade = Column(String(20), nullable=True)
    confidence = Column(Float, nullable=True)
    stage_label = Column(String(100), nullable=True)
    created_at = Column(String(50), nullable=True)


class MedicationPrescription(Base):
    __tablename__ = "medication_prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, nullable=False, index=True)
    doctor_id = Column(Integer, nullable=False, index=True)
    doctor_name = Column(String(150), nullable=False)
    tablet_name = Column(String(200), nullable=False)
    morning = Column(Integer, default=0)
    afternoon = Column(Integer, default=0)
    evening = Column(Integer, default=0)
    night = Column(Integer, default=0)
    instructions = Column(Text, nullable=True)
    created_at = Column(String(50), nullable=True)


# =========================================================
# DIGITAL DOCTOR NOTES
# =========================================================

class DoctorNote(Base):
    __tablename__ = "doctor_notes"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, nullable=False, index=True)
    embryo_id = Column(Integer, nullable=True, index=True)
    doctor_id = Column(Integer, nullable=False, index=True)
    doctor_name = Column(String(150), nullable=False)
    category = Column(String(80), default="Embryo Observation")
    title = Column(String(200), nullable=True)
    content = Column(Text, nullable=False)
    created_at = Column(String(50), nullable=False)


# =========================================================
# AI PREDICTION HISTORY
# =========================================================

class PredictionHistory(Base):
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True)
    embryo_id = Column(Integer, nullable=False, index=True)
    patient_id = Column(Integer, nullable=False, index=True)
    doctor_id = Column(Integer, nullable=False, index=True)
    exp_grade = Column(String(20), nullable=True)
    icm_grade = Column(String(20), nullable=True)
    te_grade = Column(String(20), nullable=True)
    embryo_grade = Column(String(50), nullable=True)
    exp_confidence = Column(Float, nullable=True)
    icm_confidence = Column(Float, nullable=True)
    te_confidence = Column(Float, nullable=True)
    overall_confidence = Column(Float, nullable=True)
    implantation_chance = Column(String(50), nullable=True)
    quality_tier = Column(String(30), nullable=True)  # High / Medium / Low
    model_version = Column(String(120), default="EfficientNet-B0 + CNN Ensemble")
    manual_review_required = Column(Integer, default=0)
    notes = Column(Text, nullable=True)
    created_at = Column(String(50), nullable=False)


# =========================================================
# PATIENT IVF TREATMENT TRACKING MILESTONES
# =========================================================

class TreatmentMilestone(Base):
    __tablename__ = "treatment_milestones"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, nullable=False, index=True)
    doctor_id = Column(Integer, nullable=True, index=True)
    stage_order = Column(Integer, default=1)
    stage_name = Column(String(200), nullable=False)
    category = Column(String(80), default="IVF Cycle")
    status = Column(String(40), default="Pending")  # Completed / In Progress / Pending
    target_date = Column(String(50), nullable=True)
    completed_date = Column(String(50), nullable=True)
    notes = Column(Text, nullable=True)
    updated_at = Column(String(50), nullable=True)


# =========================================================
# FOLLOW-UP REMINDERS
# =========================================================

class FollowUpReminder(Base):
    __tablename__ = "followup_reminders"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, nullable=False, index=True)
    doctor_id = Column(Integer, nullable=False, index=True)
    title = Column(String(200), nullable=False)
    due_date = Column(String(50), nullable=False)
    due_time = Column(String(40), nullable=True)
    priority = Column(String(30), default="Normal")  # High / Normal / Low
    status = Column(String(40), default="Pending")  # Pending / Completed / Missed
    notes = Column(Text, nullable=True)
    created_at = Column(String(50), nullable=False)


# =========================================================
# SECURITY & PATIENT DATA ACCESS AUDIT LOGS
# =========================================================

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True, index=True)
    role = Column(String(30), nullable=True)
    action = Column(String(120), nullable=False)
    resource = Column(String(200), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(String(50), nullable=False)


# =========================================================
# TELEHEALTH LIVE CHAT MESSAGES
# =========================================================

class TelehealthMessage(Base):
    __tablename__ = "telehealth_messages"

    id = Column(Integer, primary_key=True, index=True)
    room_id = Column(String(120), nullable=False, index=True)
    appointment_id = Column(Integer, nullable=True, index=True)
    sender_role = Column(String(30), nullable=False)  # doctor / patient
    sender_name = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(String(50), nullable=False)
