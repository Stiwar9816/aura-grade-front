"use client";

import Link from "next/link";
import {DocumentType, UserRole} from "@/interface";
import {AuthLayout} from "@/components/Auth";
import {useRegister} from "@/hooks";
import {FontAwesomeIcon} from "@fortawesome/react-fontawesome";
import {
	faArrowLeft,
	faArrowRight,
	faChalkboardTeacher,
	faCheck,
	faExclamationTriangle,
	faUserGraduate,
	faUserShield,
} from "@fortawesome/free-solid-svg-icons";
import {PASSWORD_MIN_LENGTH} from "@/utils/passwordPolicy";

const RegisterPage: React.FC = () => {
	const {
		formData,
		institutions,
		institutionsLoading,
		step,
		errors,
		showPassword,
		setShowPassword,
		isLoading,
		displayError,
		handleNextStep,
		handlePreviousStep,
		handleChange,
		handleTypeChange,
		getPasswordStrength,
	} = useRegister();

	const passwordStrength = getPasswordStrength(formData.password);

	const features = [
		{
			icon: <FontAwesomeIcon icon={faUserGraduate} />,
			title: "Panel de Estudiante",
			description: "Consulta tus tareas, entregas y observaciones publicadas",
			gradient: "from-cyan-500 to-blue-500",
		},
		{
			icon: <FontAwesomeIcon icon={faChalkboardTeacher} />,
			title: "Herramientas de Docente",
			description: "Define criterios y revisa los borradores antes de publicar",
			gradient: "from-purple-500 to-electric-500",
		},
		{
			icon: <FontAwesomeIcon icon={faUserShield} />,
			title: "Acceso por institución",
			description: "Cada rol tiene acceso a sus cursos y actividades",
			gradient: "from-emerald-500 to-green-500",
		},
	];

	return (
		<AuthLayout
			title="Crea tu cuenta"
			subtitle="Solicita acceso a tu institución. Los campos con * son obligatorios."
			features={features}
			heroTitle={
				<>
					Tu trabajo académico, <span className="text-electric-600">en un solo lugar.</span>
				</>
			}
		>
			{/* Steps Indicator */}
			<div className="mb-8">
				<div className="flex items-center justify-between mb-2">
					<span className="text-xs font-bold text-electric-500 uppercase tracking-widest">
						Paso {step} de 3
					</span>
					<span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
						{step === 1
							? "Información"
							: step === 2
								? "Seguridad"
								: "Finalizar"}
					</span>
				</div>
				<div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
					<div
						className="h-full bg-electric-500 transition-all duration-500 ease-out"
						style={{width: `${(step / 3) * 100}%`}}
					/>
				</div>
			</div>

			{displayError && (
				<div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
					<div className="flex items-center gap-3">
						<span className="text-red-600">
							<FontAwesomeIcon icon={faExclamationTriangle} />
						</span>
						<span className="text-red-700">{displayError}</span>
					</div>
				</div>
			)}
			{/* Step 1: Personal Info */}
			{step === 1 && (
				<div className="space-y-6">
					<div>
						<h2 className="text-xl font-bold text-gray-900 mb-2">
							Información personal
						</h2>
						<p className="text-gray-600">Comencemos con tus datos básicos</p>
					</div>

					<div>
						<label htmlFor="institutionId" className="block text-sm font-medium text-gray-700 mb-2">
							Institución *
						</label>
						<select
							aria-invalid={Boolean(errors.institutionId)} aria-describedby={errors.institutionId ? "institutionId-error" : undefined} id="institutionId" name="institutionId"
							value={formData.institutionId}
							onChange={handleChange}
							disabled={institutionsLoading}
							className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all bg-white disabled:bg-gray-100 ${
								errors.institutionId
									? "border-red-500"
									: "border-gray-300 focus:border-electric-500"
							}`}
						>
							<option value="">
								{institutionsLoading
									? "Cargando instituciones..."
									: "Selecciona tu institución"}
							</option>
							{institutions.map((institution) => (
								<option key={institution.id} value={institution.id}>
									{institution.name}
								</option>
							))}
						</select>
						{errors.institutionId && (
							<p id="institutionId-error" role="alert" className="mt-1 text-sm text-red-600">
								{errors.institutionId}
							</p>
						)}
						{!institutionsLoading && institutions.length === 0 && (
							<p className="mt-1 text-sm text-amber-700">
								No hay instituciones disponibles para registro.
							</p>
						)}
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						<div>
							<label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
								Nombre *
							</label>
							<input
								type="text"
								autoComplete="given-name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "name-error" : undefined} id="name" name="name"
								value={formData.name}
								onChange={handleChange}
								className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all ${
									errors.name
										? "border-red-500"
										: "border-gray-300 focus:border-electric-500"
								}`}
								placeholder="Ej: María"
							/>
							{errors.name && (
								<p id="name-error" role="alert" className="mt-1 text-sm text-red-600">{errors.name}</p>
							)}
						</div>

						<div>
							<label htmlFor="last_name" className="block text-sm font-medium text-gray-700 mb-2">
								Apellido *
							</label>
							<input
								type="text"
								autoComplete="family-name" aria-invalid={Boolean(errors.last_name)} aria-describedby={errors.last_name ? "last_name-error" : undefined} id="last_name" name="last_name"
								value={formData.last_name}
								onChange={handleChange}
								className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all ${
									errors.last_name
										? "border-red-500"
										: "border-gray-300 focus:border-electric-500"
								}`}
								placeholder="Ej: González"
							/>
							{errors.last_name && (
								<p id="last_name-error" role="alert" className="mt-1 text-sm text-red-600">{errors.last_name}</p>
							)}
						</div>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						<div>
							<label htmlFor="documentType" className="block text-sm font-medium text-gray-700 mb-2">
								Tipo de Documento *
							</label>
							<select
								aria-invalid={Boolean(errors.documentType)} aria-describedby={errors.documentType ? "documentType-error" : undefined} id="documentType" name="documentType"
								value={formData.documentType}
								onChange={handleChange}
								className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all bg-white ${
									errors.documentType
										? "border-red-500"
										: "border-gray-300 focus:border-electric-500"
								}`}
							>
								<option value="">Seleccionar...</option>
								<option value={DocumentType.CITIZENSHIP_CARD}>
									Cédula de Ciudadanía
								</option>
								<option value={DocumentType.PASSPORT}>Pasaporte</option>
								<option value={DocumentType.CIVIL_REGISRTRY}>
									Registro Civil
								</option>
								<option value={DocumentType.IDENTITY_CARD}>
									Tarjeta de Identidad
								</option>
								<option value={DocumentType.MILITARY_ID}>
									Libreta Militar
								</option>
								<option value={DocumentType.FOREIGNER_CARD}>
									Cédula de Extranjería
								</option>
							</select>
							{errors.documentType && (
								<p id="documentType-error" role="alert" className="mt-1 text-sm text-red-600">
									{errors.documentType}
								</p>
							)}
						</div>

						<div>
							<label htmlFor="documentNum" className="block text-sm font-medium text-gray-700 mb-2">
								Documento de Identidad *
							</label>
							<input
								type="text"
								aria-invalid={Boolean(errors.documentNum)} aria-describedby={errors.documentNum ? "documentNum-error" : undefined} id="documentNum" name="documentNum"
								value={formData.documentNum}
								onChange={handleChange}
								className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all ${
									errors.documentNum
										? "border-red-500"
										: "border-gray-300 focus:border-electric-500"
								}`}
								placeholder="Ej: 1234567890"
							/>
							{errors.documentNum && (
								<p id="documentNum-error" role="alert" className="mt-1 text-sm text-red-600">
									{errors.documentNum}
								</p>
							)}
						</div>

						<div>
							<label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
								Teléfono *
							</label>
							<input
								type="tel"
								inputMode="numeric"
								autoComplete="tel" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "phone-error" : undefined} id="phone" name="phone"
								value={formData.phone}
								onChange={handleChange}
								className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all ${
									errors.phone
										? "border-red-500"
										: "border-gray-300 focus:border-electric-500"
								}`}
								placeholder="Ej: 3001234567"
							/>
							{errors.phone && (
								<p id="phone-error" role="alert" className="mt-1 text-sm text-red-600">{errors.phone}</p>
							)}
						</div>
						<div>
							<label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
								Correo electrónico *
							</label>
							<input
								type="email"
								autoComplete="email" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} id="email" name="email"
								value={formData.email}
								onChange={handleChange}
								className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all ${
									errors.email
										? "border-red-500"
										: "border-gray-300 focus:border-electric-500"
								}`}
								placeholder="tu@email.com"
								required
							/>
							{errors.email && (
								<p id="email-error" role="alert" className="mt-1 text-sm text-red-600">{errors.email}</p>
							)}
						</div>
					</div>

					<div>
						<p className="block text-sm font-medium text-gray-700 mb-4">¿Cómo usarás AuraGrade? *</p>
						<div className="grid grid-cols-1 gap-4">
							<button
								type="button"
								aria-pressed={formData.userType === UserRole.STUDENT} onClick={() => handleTypeChange("userType", UserRole.STUDENT)}
								className={`p-4 border-2 rounded-xl text-left transition-all ${
									formData.userType === UserRole.STUDENT
										? "border-electric-500 bg-electric-50"
										: "border-gray-300 hover:border-gray-400"
								}`}
							>
								<div className="flex items-center gap-3">
									<div
										className={`p-2 rounded-lg ${
											formData.userType === UserRole.STUDENT
												? "bg-electric-100"
												: "bg-gray-100"
										}`}
									>
										<span className="text-xl">
											<FontAwesomeIcon icon={faUserGraduate} />
										</span>
									</div>
									<div>
										<div className="font-semibold text-gray-900">
											Como Estudiante
										</div>
										<div className="text-sm text-gray-600 mt-1">
											Entregar tareas y recibir feedback de IA
										</div>
									</div>
								</div>
							</button>

							<button
								type="button"
								aria-pressed={formData.userType === UserRole.TEACHER} onClick={() => handleTypeChange("userType", UserRole.TEACHER)}
								className={`p-4 border-2 rounded-xl text-left transition-all ${
									formData.userType === UserRole.TEACHER
										? "border-electric-500 bg-electric-50"
										: "border-gray-300 hover:border-gray-400"
								}`}
							>
								<div className="flex items-center gap-3">
									<div
										className={`p-2 rounded-lg ${
											formData.userType === UserRole.TEACHER
												? "bg-electric-100"
												: "bg-gray-100"
										}`}
									>
										<span className="text-xl">
											<FontAwesomeIcon icon={faChalkboardTeacher} />
										</span>
									</div>
									<div>
										<div className="font-semibold text-gray-900">
											Como Docente
										</div>
										<div className="text-sm text-gray-600 mt-1">
											Evaluar trabajos y analizar progreso
										</div>
									</div>
								</div>
							</button>
						</div>
						{errors.userType && (
							<p className="mt-2 text-sm text-red-600">{errors.userType}</p>
						)}
					</div>
				</div>
			)}

			{/* Step 2: Security */}
			{step === 2 && (
				<div className="space-y-6">
					<div>
						<h2 className="text-xl font-bold text-gray-900 mb-2">
							Seguridad de tu cuenta
						</h2>
						<p className="text-gray-600">
							Crea una contraseña segura para proteger tu cuenta
						</p>
					</div>

					<div>
						<label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
							Contraseña *
						</label>
						<div className="relative">
							<input
								type={showPassword ? "text" : "password"}
								autoComplete="new-password" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} id="password" name="password"
								value={formData.password}
								onChange={handleChange}
								className={`w-full px-4 py-3 pr-12 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all ${
									errors.password
										? "border-red-500"
										: "border-gray-300 focus:border-electric-500"
								}`}
								placeholder="••••••••"
							/>
							<button
								type="button"
								aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                                aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}
								className="absolute inset-y-0 right-0 min-w-11 flex items-center justify-center"
							>
								{showPassword ? (
									<svg
										className="h-5 w-5 text-gray-500"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L6.59 6.59m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"
										/>
									</svg>
								) : (
									<svg
										className="h-5 w-5 text-gray-500"
										fill="none"
										stroke="currentColor"
										viewBox="0 0 24 24"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
										/>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
										/>
									</svg>
								)}
							</button>
						</div>
						{errors.password && (
							<p id="password-error" role="alert" className="mt-1 text-sm text-red-600">{errors.password}</p>
						)}

						{/* Password Strength */}
						{formData.password && (
							<div className="mt-3">
								<div className="flex items-center justify-between mb-1">
									<span className="text-sm text-gray-700">
										Seguridad de la contraseña:
									</span>
									<span
										className={`text-sm font-medium ${
											passwordStrength.color === "bg-green-500" ||
											passwordStrength.color === "bg-emerald-500"
												? "text-green-600"
												: passwordStrength.color === "bg-blue-500"
													? "text-blue-600"
													: passwordStrength.color === "bg-yellow-500"
														? "text-yellow-600"
														: passwordStrength.color === "bg-orange-500"
															? "text-orange-600"
															: "text-red-600"
										}`}
									>
										{passwordStrength.label}
									</span>
								</div>
								<div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
									<div
										className={`h-full ${passwordStrength.color} transition-all duration-300`}
										style={{
											width: `${(passwordStrength.score / 5) * 100}%`,
										}}
									/>
								</div>
								<ul className="mt-2 space-y-1 text-sm text-gray-600">
									<li className="flex items-center gap-2">
										<span
											className={
												formData.password.length >= PASSWORD_MIN_LENGTH
													? "text-green-500"
													: "text-gray-500"
											}
										>
											{formData.password.length >= PASSWORD_MIN_LENGTH
												? <FontAwesomeIcon icon={faCheck} />
												: <FontAwesomeIcon icon={faExclamationTriangle} />}
										</span>
										<span>Al menos {PASSWORD_MIN_LENGTH} caracteres</span>
									</li>
									<li className="flex items-center gap-2">
										<span className="text-electric-500">•</span>
										<span>
											No debe contener espacios ni otros caracteres en blanco.
										</span>
									</li>
								</ul>
							</div>
						)}
					</div>

					<div>
						<label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
							Confirmar contraseña *
						</label>
						<input
							type="password"
							autoComplete="new-password" aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined} id="confirmPassword" name="confirmPassword"
							value={formData.confirmPassword}
							onChange={handleChange}
							className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-electric-200 outline-none transition-all ${
								errors.confirmPassword
									? "border-red-500"
									: "border-gray-300 focus:border-electric-500"
							}`}
							placeholder="••••••••"
						/>
						{errors.confirmPassword && (
							<p id="confirmPassword-error" role="alert" className="mt-1 text-sm text-red-600">
								{errors.confirmPassword}
							</p>
						)}
					</div>
				</div>
			)}

			{/* Step 3: Confirmation */}
			{step === 3 && (
				<div className="space-y-6">
					<div>
						<h2 className="text-xl font-bold text-gray-900 mb-2">
							Últimos detalles
						</h2>
						<p className="text-gray-600">Revisa y confirma tu información</p>
					</div>

					{/* Summary Card */}
					<div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
						<h3 className="font-semibold text-gray-900 mb-4">
							Resumen de tu cuenta
						</h3>
						<div className="space-y-4">
							<div className="grid grid-cols-2 gap-4">
								<div>
									<div className="text-sm text-gray-600">Nombre completo</div>
									<div className="font-medium text-gray-900">
										{formData.name} {formData.last_name}
									</div>
								</div>
								<div>
									<div className="text-sm text-gray-600">Tipo de usuario</div>
									<div className="font-medium text-gray-900">
										{formData.userType === UserRole.STUDENT ? (
											<>
												<FontAwesomeIcon icon={faUserGraduate} /> Estudiante
											</>
										) : (
											<>
												<FontAwesomeIcon icon={faChalkboardTeacher} /> Docente
											</>
										)}
									</div>
								</div>
							</div>
							<div>
								<div className="text-sm text-gray-600">Correo electrónico</div>
								<div className="font-medium text-gray-900">
									{formData.email}
								</div>
							</div>
							<div>
								<div className="text-sm text-gray-600">Institución</div>
								<div className="font-medium text-gray-900">
									{institutions.find(
										(institution) =>
											institution.id === formData.institutionId,
									)?.name || "Sin seleccionar"}
								</div>
							</div>
						</div>
					</div>

					{/* Terms and Conditions */}
					<div className="space-y-4">
						<label className="flex items-start gap-3">
							<input
								type="checkbox"
								name="acceptTerms"
								checked={formData.acceptTerms}
								onChange={handleChange}
								className="mt-1 h-4 w-4 text-electric-500 rounded border-gray-300 focus:ring-electric-200"
							/>
							<div>
								<span className="text-sm text-gray-700">
									Acepto los{" "}
									<Link
										href="/terms"
										className="text-electric-500 hover:text-electric-600 font-medium"
									>
										Términos de Servicio
									</Link>{" "}
									y la{" "}
									<Link
										href="/privacy"
										className="text-electric-500 hover:text-electric-600 font-medium"
									>
										Política de Privacidad
									</Link>{" "}
									de AuraGrade *
								</span>
								{errors.acceptTerms && (
									<p className="mt-1 text-sm text-red-600">
										{errors.acceptTerms}
									</p>
								)}
							</div>
						</label>
					</div>
				</div>
			)}

			{/* Navigation */}
			<div className="flex justify-between mt-8 pt-8 border-t border-gray-200">
				<button
					type="button"
					onClick={handlePreviousStep}
					className={`px-6 py-3 rounded-xl font-medium transition-colors ${
						step === 1
							? "text-gray-500 cursor-not-allowed"
							: "text-gray-700 hover:text-gray-900 hover:bg-gray-100"
					}`}
					disabled={step === 1}
				>
					<FontAwesomeIcon icon={faArrowLeft} /> Anterior
				</button>

				<button
					type="button"
					onClick={handleNextStep}
					disabled={isLoading}
					className={`px-6 py-3 rounded-xl font-semibold transition-all ${
						isLoading
							? "bg-gray-400 text-white cursor-not-allowed"
							: "bg-electric-500 text-white hover:bg-electric-600"
					}`}
				>
					{isLoading ? (
						<span className="flex items-center gap-2">
							<svg
								className="animate-spin h-5 w-5 text-white"
								fill="none"
								viewBox="0 0 24 24"
							>
								<circle
									className="opacity-25"
									cx="12"
									cy="12"
									r="10"
									stroke="currentColor"
									strokeWidth="4"
								/>
								<path
									className="opacity-75"
									fill="currentColor"
									d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
								/>
							</svg>
							{step === 3 ? "Creando cuenta..." : "Procesando..."}
						</span>
					) : step === 3 ? (
						"Crear cuenta"
					) : (
						<span>
							Continuar <FontAwesomeIcon icon={faArrowRight} />
						</span>
					)}
				</button>
			</div>

			{/* Footer Link */}
			<div className="mt-8 pt-8 border-t border-gray-100 text-center">
				<p className="text-gray-600">
					¿Ya tienes una cuenta?{" "}
					<Link
						href="/login"
						className="text-electric-500 hover:text-electric-600 font-medium"
					>
						Inicia sesión aquí
					</Link>
				</p>
			</div>
		</AuthLayout>
	);
};

export default RegisterPage;
