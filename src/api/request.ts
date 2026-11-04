import axios from "axios";

const request = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_BASE_URL,
    withCredentials: true,
    headers: {
        Accept: "application/json",
    },
});

export default request;
