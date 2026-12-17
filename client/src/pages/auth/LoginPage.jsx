import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { loginAsync, usersSelector } from "../../redux/slices/usersSlice";
import { ClipLoader } from "react-spinners";
import { RiEyeCloseFill } from "react-icons/ri";
import { FaEye } from "react-icons/fa";
import InstagramLogo from "../../components/common/InstagramLogo";
import playstoreBadge from "../../assets/playstore.svg";
import microsoftBadge from "../../assets/microsoft.svg";
import facebookIcon from "../../assets/facebook.svg";

export function LoginPage() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const { loginLoading } = useSelector(usersSelector);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const result = await dispatch(
        loginAsync({ identifier, password })
      ).unwrap();
      if (result) {
        setIdentifier("");
        setPassword("");
        navigate("/");
      }
    } catch {
      // The thunk already shows an error toast
    }
  };

  return (
    <>
      <div className="w-5/6 md:w-[22rem] flex flex-col px-8 py-6 justify-center items-center mx-auto mt-10 sm:border rounded-lg shadow-lg select-none bg-white">
        <InstagramLogo />

        <form onSubmit={handleLogin} className="flex flex-col items-center w-full">
          <input
            className="my-1 px-3 py-1 h-10 border-2 w-full text-sm focus:outline-slate-600 rounded"
            type="text"
            name="identifier"
            required
            placeholder="Username, Email, or Mobile Number"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
          />

          <div className="w-full relative">
            <input
              className="my-1 px-3 py-1 h-10 border-2 w-full text-sm focus:outline-slate-600 rounded pr-10"
              type={showPassword ? "text" : "password"}
              name="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <span
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-gray-600"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <RiEyeCloseFill className="text-xl" /> : <FaEye className="text-xl" />}
            </span>
          </div>

          <button
            className="bg-sky-400 w-full text-white rounded-lg my-2 p-2 font-medium hover:bg-sky-600 select-none transition flex justify-center items-center"
            type="submit"
            disabled={loginLoading}
          >
            {loginLoading ? (
              <ClipLoader color={"#ffffff"} loading={true} size={20} />
            ) : (
              "Login"
            )}
          </button>

          <div className="my-4 flex items-center gap-2 w-full">
            <span className="w-1/2 border-t-2"></span>
            <p className="font-medium text-gray-500 mx-2">OR</p>
            <span className="w-1/2 border-t-2"></span>
          </div>

          <div className="flex items-center gap-2 cursor-pointer hover:opacity-80">
            <img
              className="h-5 w-5"
              src={facebookIcon}
              alt="Facebook"
            />
            <p className="text-[#385185] font-medium text-sm">Log in With Facebook</p>
          </div>

          <Link to="/forgot-password" className="text-[#385185] text-sm my-4 hover:underline">
            Forgotten your password?
          </Link>
        </form>
      </div>

      <div className="w-5/6 text-center md:w-[22rem] mx-auto my-5 py-4 sm:border rounded-lg shadow-lg bg-white">
        <p className="text-base">
          Don&apos;t have an account?{" "}
          <Link to="/sign-up" className="text-sky-500 font-medium cursor-pointer select-none hover:underline">
            Sign Up
          </Link>
        </p>
      </div>

      <div className="mx-auto my-2 w-[22rem] flex flex-col items-center gap-5 select-none">
        <p className="text-center text-sm text-gray-600">Get The App</p>
        <div className="flex w-full gap-2 justify-center">
          <div className="hover:opacity-90 transition cursor-default">
            <img
              className="h-10 object-contain"
              src={playstoreBadge}
              alt="Get it on Google Play"
            />
          </div>
          <div className="hover:opacity-90 transition cursor-default">
            <img
              className="h-10 object-contain"
              src={microsoftBadge}
              alt="Get it from Microsoft"
            />
          </div>
        </div>
      </div>

      <footer className="py-10 flex flex-col gap-2.5 items-center text-xs text-gray-500 w-auto px-4">
        <div className="flex gap-4 flex-wrap justify-center items-center text-gray-400">
          <span>English (UK)</span>
          <span>© 2026 Socialgram by Parmod Kumar</span>
        </div>
        <p className="text-[11px] text-gray-400 text-center max-w-lg mt-1 leading-relaxed">
          Educational Portfolio Project • Inspired by social platforms. Not affiliated with, sponsored by, or endorsed by Meta Platforms, Inc.
        </p>
      </footer>
    </>
  );
}

export default LoginPage;
