const INPUT_CLASS =
  "w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-900 focus:ring-1 focus:ring-[#0095F6] focus:border-[#0095F6] focus:outline-none transition";

function Field({ id, label, required, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wider">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export function BasicFields({ formData, errors, onChange }) {
  const inputProps = (id) => ({ id, value: formData[id], onChange, className: INPUT_CLASS });

  return (
    <div className="space-y-4">
      <Field id="name" label="Full Name" required error={errors.name}>
        <input type="text" placeholder="Full name" {...inputProps("name")} />
      </Field>
      <Field id="email" label="Email" required error={errors.email}>
        <input type="email" placeholder="Email" {...inputProps("email")} />
      </Field>
      <Field id="username" label="Username" required error={errors.username}>
        <input type="text" placeholder="Username" {...inputProps("username")} />
      </Field>
      <Field id="bio" label="Bio">
        <textarea
          rows={3}
          maxLength={150}
          placeholder="Write something about yourself..."
          {...inputProps("bio")}
          className={`${INPUT_CLASS} resize-none`}
        />
        <div className="text-right text-[11px] text-gray-400 mt-0.5">{formData.bio.length}/150</div>
      </Field>
    </div>
  );
}

export function AdditionalFields({ formData, onChange }) {
  const inputProps = (id) => ({ id, value: formData[id], onChange, className: INPUT_CLASS });

  return (
    <div className="space-y-4">
      <Field id="phone" label="Phone Number">
        <input type="tel" placeholder="10-digit mobile number" {...inputProps("phone")} />
      </Field>
      <Field id="website" label="Website">
        <input type="url" placeholder="https://example.com" {...inputProps("website")} />
      </Field>
      <Field id="dateOfBirth" label="Date of Birth">
        <input type="date" {...inputProps("dateOfBirth")} />
      </Field>
      <Field id="gender" label="Gender">
        <select {...inputProps("gender")} className={`${INPUT_CLASS} bg-white`}>
          <option value="">Select gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
          <option value="other">Other</option>
        </select>
      </Field>
    </div>
  );
}
