import { app } from "../config/firebase.js";
import { getAuth } from "firebase-admin/auth";
import User from "../models/user.model.js";
import jwt from "jsonwebtoken";

export const login = async (req, res) => {
    try {
        const { token: firebaseToken } = req.body;

        // 1. Check Firebase token
        if (!firebaseToken) {
            return res.status(400).json({
                message: "Firebase token not found"
            });
        }

        // 2. Verify Firebase token
        const decoded = await getAuth(app).verifyIdToken(firebaseToken);

        // 3. Find existing user or create new user
        const user = await User.findOneAndUpdate(
            { firebaseUid: decoded.uid },
            {
                $set: {
                    name: decoded.name,
                    email: decoded.email,
                    profilePicture: decoded.picture
                },
                $setOnInsert: {
                    firebaseUid: decoded.uid
                }
            },
            {
                upsert: true,
                returnDocument: "after"
            }
        );

        // 4. Generate JWT
        const token = jwt.sign(
            {
                userId: user._id,
                firebaseUid: user.firebaseUid,
                email: user.email
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "7d"
            }
        );

        //5. Saving token in cookie
        const isProduction = process.env.NODE_ENV === "production";

        res.cookie("token", token, {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: "/",
        });
        


        // 6. Send response
        return res.status(200).json({
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                profilePicture: user.profilePicture
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: `Login error ${error}`
        });
    }
};


export const logout = async (req, res) => {
  try {
    const isProduction = process.env.NODE_ENV === "production";
    res.clearCookie("token", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
    });

    return res.status(200).json({
      message: "Logout successful",
    });
  } catch (error) {
    return res.status(500).json({
      message: `Logout error ${error}`,
    });
  }
};


export const me=async (req,res)=>{
    try{
        const user=req.user
        return res.status(200).json({user})

    }catch(error){
        return res.status(500).json({
            message:`me error ${error}`
        })
    }
}