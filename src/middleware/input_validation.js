import joi from 'joi'

function input_validation(request, response, next){
    const schema = joi.object({
       username: joi.string().min(3).max(50).required(),
       email: joi.string().email().required(),
       password: joi.string().min(6).max(50).required()

    });

    const {error} = schema.validate(request.body)
    if(error)  return response
    .status(400)
    .json({
      success: false,
      message: 'bad request',
      error: error.details[0].message
    })

    next()
}

export function login_validation(request, response, next){
    const schema = joi.object({
       email: joi.string().email().required(),
       password: joi.string().required()
    });

    const {error} = schema.validate(request.body)
    if(error) return response
    .status(400)
    .json({
      success: false,
      message: 'bad request',
      error: error.details[0].message
    })

    next()
}

export default input_validation