// Solo celulares de Colombia: 10 dígitos que empiezan por 3, sin indicativo (+57).
export const PHONE_ERROR = "Ingresa un celular colombiano: 10 dígitos que empiecen por 3, sin +57.";

export const isValidPhone = (value: string) => /^3\d{9}$/.test(value);

// Rechaza (no recorta) lo que pase de 10 dígitos, para no guardar un número
// pegado con indicativo a medias. Borrar sí se permite en valores antiguos.
export const nextPhoneValue = (previous: string, input: string) => {
	const digits = input.replace(/\D/g, "");
	return digits.length <= 10 || digits.length < previous.length
		? digits
		: previous;
};
